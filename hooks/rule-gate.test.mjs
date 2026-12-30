import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseFrontmatter,
  compileCondition,
  globMatches,
  parseScope,
  scopeMatches,
  loadRules,
  normalizeToolCall,
  evaluate,
  runHook,
} from "./rule-gate.mjs";
import { runSessionStart } from "./session-start.mjs";
import { computeCodexHookTrustedHash, syncCodexConfigTrustedHashes } from "./install.mjs";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const rulesDir = path.join(repoRoot, "rules");
const rules = loadRules([rulesDir]);

// Isolate all test telemetry from ~/.local/state/rule-gate/hits.jsonl!
const suiteTmpLog = path.join(os.tmpdir(), `rule-gate-suite-${process.pid}.jsonl`);
process.env.RULE_GATE_LOG_PATH = suiteTmpLog;
after(() => {
  fs.rmSync(suiteTmpLog, { force: true });
});

// Helper to build fixture snippets that deliberately violate rules under test
const fx = (...parts) => parts.join("");

test("frontmatter: double-quoted regex with escapes survives parsing", () => {
  const { meta, body } = parseFrontmatter(
    '---\ndescription: "x"\ncondition: "useEffect\\\\("\ntier: block\n---\n\nBody text.\n',
  );
  assert.equal(meta.condition, "useEffect\\(");
  assert.equal(meta.tier, "block");
  assert.equal(body, "Body text.");
  assert.doesNotThrow(() => compileCondition(meta.condition));
});

test("frontmatter: inline flags compile to RegExp flags", () => {
  const re = compileCondition("(?m)^assert True$");
  assert.ok(re.multiline);
  assert.ok(re.test(fx("x = 1\n", "assert", " True")));
});

test("glob: bare globs match basenames anywhere in the tree", () => {
  assert.ok(globMatches("*.test.*", "src/deep/foo.test.ts"));
  assert.ok(globMatches("test_*.py", "tests/test_api.py"));
  assert.ok(!globMatches("*.test.*", "src/foo.ts"));
});

test("scope: tool tokens parse and filter by kind + glob", () => {
  const tokens = parseScope("tool:edit(*.test.*), tool:bash, text");
  assert.ok(scopeMatches(tokens, "edit", "a/b.test.ts"));
  assert.ok(!scopeMatches(tokens, "edit", "a/b.ts"));
  assert.ok(scopeMatches(tokens, "bash", undefined));
  assert.ok(!scopeMatches(tokens, "write", "a/b.test.ts"));
});

test("repo rules load with conditions and tiers", () => {
  const names = rules.map((r) => r.name).sort();
  assert.ok(names.includes("no-internal-mocks"));
  assert.ok(names.includes("no-git-bypass"));
  assert.ok(names.includes("no-unlinked-suppressions"));
  assert.equal(rules.find((r) => r.name === "no-internal-mocks").tier, "block");
  assert.equal(rules.find((r) => r.name === "no-unlinked-suppressions").tier, "block");
  assert.equal(rules.find((r) => r.name === "no-lint-suppressions").tier, "nudge");
});

test("no-internal-mocks: blocks relative-path mocks in test files at PreToolUse", () => {
  const targets = normalizeToolCall("Edit", {
    file_path: "/repo/src/user.test.ts",
    new_string: fx("jest.mock(", '"../db/client");'),
  });
  const v = evaluate(rules, "PreToolUse", targets);
  assert.equal(v.length, 1);
  assert.equal(v[0].rule.name, "no-internal-mocks");
});

test("no-internal-mocks: vitest and ESM variants match", () => {
  for (const snippet of [
    fx("vi.mock(", "'./service')"),
    fx("vi.doMock(", "'@/lib/auth')"),
    fx("jest.unstable_mockModule(", "'../x.mjs', () => ({}))"),
  ]) {
    const targets = normalizeToolCall("Write", { file_path: "a.spec.ts", content: snippet });
    assert.equal(evaluate(rules, "PreToolUse", targets).length, 1, snippet);
  }
});

test("no-internal-mocks: boundary mocks and non-test files pass", () => {
  const external = normalizeToolCall("Edit", {
    file_path: "a.test.ts",
    new_string: 'vi.mock("stripe")',
  });
  assert.equal(evaluate(rules, "PreToolUse", external).length, 0);
  const nonTest = normalizeToolCall("Edit", {
    file_path: "src/setup.ts",
    new_string: fx("jest.mock(", '"./db")'),
  });
  assert.equal(evaluate(rules, "PreToolUse", nonTest).length, 0);
});

test("no-test-tautologies: catches placeholder assertions", () => {
  const hits = normalizeToolCall("Edit", {
    file_path: "x.test.js",
    new_string: fx("expect(true).", "toBe(true);"),
  });
  assert.equal(evaluate(rules, "PreToolUse", hits)[0]?.rule.name, "no-test-tautologies");
  const real = normalizeToolCall("Edit", {
    file_path: "x.test.js",
    new_string: "expect(result.total).toBe(42);",
  });
  assert.equal(evaluate(rules, "PreToolUse", real).length, 0);
});

test("no-git-bypass: force push blocked, lease-protected push allowed", () => {
  const forced = normalizeToolCall("Bash", { command: "git push origin main --force" });
  assert.equal(evaluate(rules, "PreToolUse", forced)[0]?.rule.name, "no-git-bypass");
  const noVerify = normalizeToolCall("Bash", { command: "git commit -m x --no-verify" });
  assert.equal(evaluate(rules, "PreToolUse", noVerify).length, 1);
  const lease = normalizeToolCall("Bash", { command: "git push --force-with-lease origin main" });
  assert.equal(evaluate(rules, "PreToolUse", lease).length, 0);
});

test("no-sidecar-directories: blocks creating sidecar repo dirs and T3 projects, allows branches/worktrees/cleanup", () => {
  for (const cmd of [
    "mkdir -p ~/dev/fond-v2",
    "mkdir /Volumes/Dev/fond-v2",
    "cd /Volumes/Dev && mkdir fond-v2",
    "cd ~/dev && git clone https://github.com/eggdev/fond.git fond-v2",
    "git clone https://github.com/eggdev/fond.git ~/dev/fond-v2",
    "git worktree add ../fond-v2 -b feat/v2",
    "rsync -a /Volumes/Dev/fond/ /Volumes/Dev/fond-new/",
    "mv /Volumes/Dev/fond /Volumes/Dev/fond-v1-archive",
    "cp -R ~/dev/neighborhood ../neighborhood-rewrite",
    "ln -s /Volumes/Dev/fond-v2 ~/dev/fond-v2",
  ]) {
    const targets = normalizeToolCall("Bash", { command: cmd });
    assert.equal(evaluate(rules, "PreToolUse", targets)[0]?.rule.name, "no-sidecar-directories", cmd);
  }
  for (const cmd of [
    "rm -rf /Volumes/Dev/fond-v1-archive",
    "mkdir -p apps/web/src/api-v2",
    "git checkout -b feat/fond-v2",
    "git worktree add ../fond.worktrees/feat-v2 -b feat/v2",
    "git clone https://github.com/eggdev/agent-archive.git ~/dev/agent-archive",
  ]) {
    const targets = normalizeToolCall("Bash", { command: cmd });
    assert.equal(evaluate(rules, "PreToolUse", targets).length, 0, cmd);
  }

  const badProject = normalizeToolCall("mcp_t3-code_tool_call", {
    name: "t3_project_create",
    arguments: { title: "fond-v2", workspaceRoot: "/Volumes/Dev/fond-v2" },
  });
  assert.equal(evaluate(rules, "PreToolUse", badProject)[0]?.rule.name, "no-sidecar-directories");

  const badClone = normalizeToolCall("mcp_t3-code_tool_call", {
    name: "t3_project_clone",
    arguments: { destinationPath: "/Volumes/Dev/fond-rewrite" },
  });
  assert.equal(evaluate(rules, "PreToolUse", badClone)[0]?.rule.name, "no-sidecar-directories");

  const goodProject = normalizeToolCall("mcp_t3-code_tool_call", {
    name: "t3_project_create",
    arguments: { title: "fond", workspaceRoot: "/Volumes/Dev/fond" },
  });
  assert.equal(evaluate(rules, "PreToolUse", goodProject).length, 0);
});

test("no-sidecar-workers: blocks -v2 worker names in wrangler config, allows canonical name", () => {
  const bad = normalizeToolCall("Edit", {
    file_path: "infra/cloudflare-do-sync/wrangler.jsonc",
    new_string: '  "name": "fond-v2",',
  });
  assert.equal(evaluate(rules, "PreToolUse", bad)[0]?.rule.name, "no-sidecar-workers");

  const good = normalizeToolCall("Edit", {
    file_path: "infra/cloudflare-do-sync/wrangler.jsonc",
    new_string: '  "name": "fond",',
  });
  assert.equal(evaluate(rules, "PreToolUse", good).length, 0);
});

test("no-unlinked-suppressions: blocks @ts-nocheck, @ts-ignore, biome-ignore, oxlint-disable without https:// URL at PreToolUse with root-cause diagnostic", () => {
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_RULES_DIR = rulesDir;
  try {
    const blockedCases = [
      [fx("// ", "@ts-nocheck"), /Root-cause fix for `@ts-nocheck`/],
      [fx("  // ", "@ts-ignore"), /Root-cause fix for `@ts-ignore`/],
      [fx("const x = y; // ", "@ts-ignore"), /Root-cause fix for `@ts-ignore`/],
      [fx("// ", "biome-ignore lint/suspicious/noExplicitAny: lazy"), /Root-cause fix for `biome-ignore`/],
      [fx("// ", "oxlint-disable-next-line no-explicit-any"), /Root-cause fix for `oxlint-disable`/],
      [fx("\x2f* ", "eslint-disable *\x2f\nexport const a = 1;"), /Root-cause fix for file-wide `eslint-disable`/],
    ];
    for (const [snippet, expectedHint] of blockedCases) {
      const out = runHook({
        hookEventName: "PreToolUse",
        conversationId: "conv-supp",
        toolCall: {
          id: "t-supp",
          name: "write_file",
          args: { Path: "src/app.ts", Content: snippet },
        },
      });
      assert.equal(out.decision, "deny", `Expected deny for: ${snippet}`);
      assert.match(out.reason, /no-unlinked-suppressions/);
      assert.match(out.reason, expectedHint);
    }

    const allowedWithUrl = [
      fx("// ", "@ts-ignore https://github.com/microsoft/TypeScript/issues/12345"),
      fx("// ", "@ts-nocheck https://github.com/microsoft/TypeScript/issues/99999"),
      fx("// ", "biome-ignore lint/suspicious/noExplicitAny: https://github.com/biomejs/biome/issues/1"),
      fx("// ", "oxlint-disable-next-line no-explicit-any -- https://github.com/oxc-project/oxc/issues/2"),
    ];
    for (const snippet of allowedWithUrl) {
      const targets = normalizeToolCall("write_file", { Path: "src/app.ts", Content: snippet });
      assert.equal(evaluate(rules, "PreToolUse", targets).length, 0, `Expected allow for: ${snippet}`);
    }
  } finally {
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
});

test("no-lint-suppressions: line-level eslint-disable-next-line and python/rust suppressions nudge at PostToolUse only", () => {
  const targets = normalizeToolCall("Edit", {
    file_path: "src/a.ts",
    new_string: fx("// ", "eslint-disable-next-line no-console"),
  });
  assert.equal(evaluate(rules, "PreToolUse", targets).length, 0);
  assert.equal(evaluate(rules, "PostToolUse", targets)[0]?.rule.name, "no-lint-suppressions");
});

test("codex apply_patch: added lines are extracted per file and matched", () => {
  const patch = [
    "*** Begin Patch",
    "*** Update File: src/order.test.ts",
    "@@",
    "-import { db } from '../db';",
    fx("+jest.mock(", "'../db');"),
    "*** Add File: src/notes.md",
    fx("+jest.mock(", "'../db') is discouraged"),
    "*** End Patch",
  ].join("\n");
  const targets = normalizeToolCall("apply_patch", { input: patch });
  assert.equal(targets.length, 2);
  const v = evaluate(rules, "PreToolUse", targets);
  assert.equal(v.length, 1);
  assert.equal(v[0].target.filePath, "src/order.test.ts");
});

test("codex shell: array argv is joined before matching", () => {
  const targets = normalizeToolCall("shell", {
    command: ["bash", "-lc", "git push -f origin main"],
  });
  assert.equal(evaluate(rules, "PreToolUse", targets).length, 1);
});

test("process integration: PreToolUse deny JSON on stdout, exit 0, isolated RULE_GATE_LOG_PATH", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-proc-${process.pid}.jsonl`);
  try {
    const input = JSON.stringify({
      hook_event_name: "PreToolUse",
      session_id: "test-session",
      cwd: "/tmp",
      tool_name: "Edit",
      tool_input: { file_path: "a.test.ts", new_string: fx("vi.mock(", "'./x')") },
    });
    const stdout = execFileSync(process.execPath, [path.join(repoRoot, "hooks", "rule-gate.mjs")], {
      input,
      env: { ...process.env, RULE_GATE_RULES_DIR: rulesDir, RULE_GATE_LOG_PATH: tmpLog },
    }).toString();
    const out = JSON.parse(stdout);
    assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
    assert.match(out.hookSpecificOutput.permissionDecisionReason, /no-internal-mocks/);
    assert.ok(fs.existsSync(tmpLog));
  } finally {
    fs.rmSync(tmpLog, { force: true });
  }
});

const cleanAntigravityCalls = [
  ["run_command", { CommandLine: "git status" }],
  ["edit_file", { Path: "src/a.ts", Edits: [{ Target: "x", Replacement: "y" }] }],
  ["write_file", { Path: "src/a.ts", Content: "export const x = 1;" }],
  ["read_file", { Path: "src/a.ts" }],
];

const cleanHookCases = [
  ...cleanAntigravityCalls.map(([name, args]) => [
    `Antigravity PreToolUse ${name}`,
    { hookEventName: "PreToolUse", toolCall: { name, args } },
    { decision: "allow" },
  ]),
  [
    "Antigravity PostToolUse",
    { hookEventName: "PostToolUse", toolCall: { name: "run_command", args: { CommandLine: "git status" } } },
    {},
  ],
  [
    "Claude/Codex PreToolUse",
    { hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git status" } },
    null,
  ],
];

for (const [name, input, expected] of cleanHookCases) {
  test(`runHook: clean ${name}`, () => {
    assert.deepEqual(runHook(input), expected);
  });

  test(`process integration: clean ${name} exits 0 with expected stdout`, () => {
    const stdout = execFileSync(process.execPath, [path.join(repoRoot, "hooks", "rule-gate.mjs")], {
      input: JSON.stringify(input),
      env: {
        ...process.env,
        RULE_GATE_RULES_DIR: rulesDir,
        RULE_GATE_LOG_PATH: suiteTmpLog,
        RULE_GATE_DISABLE: "0",
      },
      encoding: "utf8",
    });
    assert.equal(stdout, expected === null ? "" : JSON.stringify(expected));
  });
}

test("process integration: garbage stdin fails open", () => {
  const stdout = execFileSync(process.execPath, [path.join(repoRoot, "hooks", "rule-gate.mjs")], {
    input: "not json",
    env: { ...process.env, RULE_GATE_RULES_DIR: rulesDir, RULE_GATE_LOG_PATH: suiteTmpLog },
  }).toString();
  assert.equal(stdout, "");
});

test("no-internal-mocks: matches Bun mock.module on internal paths", () => {
  const hit = normalizeToolCall("edit_file", {
    Path: "src/foo.test.ts",
    Replacement: fx("mock.module(", '"./service", () => ({}));'),
  });
  assert.equal(evaluate(rules, "PreToolUse", hit)[0]?.rule.name, "no-internal-mocks");

  const ext = normalizeToolCall("edit_file", {
    Path: "src/foo.test.ts",
    Replacement: 'mock.module("stripe", () => ({}));',
  });
  assert.equal(evaluate(rules, "PreToolUse", ext).length, 0);
});

test("antigravity: PreToolUse denies forbidden run_command, edit_file, and write_file with strict schema", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-test-${process.pid}.jsonl`);
  const prevLog = process.env.RULE_GATE_LOG_PATH;
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_LOG_PATH = tmpLog;
  process.env.RULE_GATE_RULES_DIR = rulesDir;
  try {
    const bashOut = runHook({
      hookEventName: "PreToolUse",
      conversationId: "conv-1",
      toolCall: { id: "t1", name: "run_command", args: { CommandLine: "git commit --no-verify" } },
    });
    assert.deepEqual(Object.keys(bashOut).sort(), ["decision", "reason"]);
    assert.equal(bashOut.decision, "deny");
    assert.match(bashOut.reason, /no-git-bypass/);

    const editOut = runHook({
      hookEventName: "PreToolUse",
      conversationId: "conv-1",
      toolCall: {
        id: "t2",
        name: "edit_file",
        args: {
          Path: "src/a.test.ts",
          Edits: [{ Target: "x", Replacement: fx("expect(true).", "toBe(true)") }],
        },
      },
    });
    assert.equal(editOut.decision, "deny");
    assert.match(editOut.reason, /no-test-tautologies/);

    const writeOut = runHook({
      hookEventName: "PreToolUse",
      conversationId: "conv-1",
      toolCall: {
        id: "t3",
        name: "write_file",
        args: { Path: "src/b.test.ts", Content: fx("mock.module(", '"../db", () => ({}))') },
      },
    });
    assert.equal(writeOut.decision, "deny");
    assert.match(writeOut.reason, /no-internal-mocks/);

    const logged = fs.readFileSync(tmpLog, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(logged.length, 3);
    assert.equal(logged[0].harness, "antigravity");
  } finally {
    fs.rmSync(tmpLog, { force: true });
    process.env.RULE_GATE_LOG_PATH = prevLog;
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
});

test("antigravity: PostToolUse returns {} without clobbering output and logs telemetry", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-post-${process.pid}.jsonl`);
  const prevLog = process.env.RULE_GATE_LOG_PATH;
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_LOG_PATH = tmpLog;
  process.env.RULE_GATE_RULES_DIR = rulesDir;
  try {
    const out = runHook({
      hookEventName: "PostToolUse",
      conversationId: `conv-post-${process.pid}`,
      toolCall: {
        id: "t4",
        name: "edit_file",
        args: { Path: "src/a.py", Replacement: fx("x = 1  #", " noqa") },
      },
    });
    assert.deepEqual(out, {});
    assert.ok(fs.existsSync(tmpLog));
    const entry = JSON.parse(fs.readFileSync(tmpLog, "utf8").trim());
    assert.equal(entry.rule, "no-lint-suppressions");
    assert.equal(entry.phase, "PostToolUse");
  } finally {
    fs.rmSync(tmpLog, { force: true });
    process.env.RULE_GATE_LOG_PATH = prevLog;
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
});

test("session-start: injects ONLY manifest.md (never box.md) plus bare brain/index.md links when present", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "session-start-test-"));
  const cwdTmp = fs.mkdtempSync(path.join(os.tmpdir(), "session-start-cwd-"));
  try {
    fs.writeFileSync(path.join(tmp, "manifest.md"), "# Agent Capability Manifest\n- Host: test\n");
    fs.writeFileSync(path.join(tmp, "box.md"), "# Secrets on this box\n- DO NOT DOUBLE INJECT\n");
    fs.mkdirSync(path.join(cwdTmp, "brain"), { recursive: true });
    fs.writeFileSync(
      path.join(cwdTmp, "brain", "index.md"),
      "# Architecture Brain\nIgnore verbose paragraph.\n- [Auth Flow](brain/auth.md)\n- brain/sync.md\n",
    );

    const agyOut = runSessionStart(
      { hookEventName: "SessionStart", conversationId: "c1" },
      { capDir: tmp, cwd: cwdTmp, skipRefresh: true },
    );
    assert.ok(Array.isArray(agyOut.injectSteps));
    const msg = agyOut.injectSteps[0].systemMessage.systemMessage;
    assert.match(msg, /Agent Capability Manifest/);
    assert.doesNotMatch(msg, /DO NOT DOUBLE INJECT/);
    assert.match(msg, /Brain Index \(brain\/index\.md\)/);
    assert.match(msg, /\[Auth Flow\]\(brain\/auth\.md\)/);
    assert.doesNotMatch(msg, /Ignore verbose paragraph/);

    const claudeOut = runSessionStart(
      { hook_event_name: "SessionStart", session_id: "s1" },
      { capDir: tmp, cwd: tmp, skipRefresh: true },
    );
    assert.equal(claudeOut.hookSpecificOutput.hookEventName, "SessionStart");
    assert.match(claudeOut.hookSpecificOutput.additionalContext, /Agent Capability Manifest/);
    assert.doesNotMatch(claudeOut.hookSpecificOutput.additionalContext, /DO NOT DOUBLE INJECT/);
    assert.doesNotMatch(claudeOut.hookSpecificOutput.additionalContext, /Brain Index/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.rmSync(cwdTmp, { recursive: true, force: true });
  }
});

test("process integration: symlinked repo path executes rule-gate and session-start entrypoints (macOS /Volumes/Dev parity)", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "symlink-repo-test-"));
  try {
    const symlinkRepo = path.join(tmp, "skills-link");
    fs.symlinkSync(repoRoot, symlinkRepo);
    fs.writeFileSync(path.join(tmp, "manifest.md"), "# Agent Capability Manifest\n- Host: sym\n");

    const rgOut = execFileSync(
      process.execPath,
      [path.join(symlinkRepo, "hooks", "rule-gate.mjs")],
      {
        input: JSON.stringify({
          hookEventName: "PreToolUse",
          toolCall: { name: "run_command", args: { CommandLine: "git status" } },
        }),
        env: { ...process.env, RULE_GATE_RULES_DIR: rulesDir, RULE_GATE_LOG_PATH: suiteTmpLog },
        encoding: "utf8",
      },
    );
    assert.deepEqual(JSON.parse(rgOut), { decision: "allow" });

    const ssOut = execFileSync(
      process.execPath,
      [path.join(symlinkRepo, "hooks", "session-start.mjs")],
      {
        input: JSON.stringify({ hookEventName: "SessionStart" }),
        env: { ...process.env, AGENT_CAPABILITIES_DIR: tmp },
        encoding: "utf8",
      },
    );
    assert.match(ssOut, /Agent Capability Manifest/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("codex trusted_hash: matches exact codex-rs NormalizedHookIdentity SHA-256 and updates config.toml cleanly", () => {
  assert.equal(
    computeCodexHookTrustedHash("PreToolUse", ".*", {
      type: "command",
      command: 'node "/home/clydeedgar/dev/skills/hooks/rule-gate.mjs"',
      timeout: 10,
    }),
    "sha256:93640367ba533efde48894505d54819f3a8f1d4e4b19d908f82fdae376d40d4b",
  );
  assert.equal(
    computeCodexHookTrustedHash("Stop", null, {
      type: "command",
      command: 'cd "$(git rev-parse --show-toplevel)" && mise exec -- bun .agents/hooks/end-of-turn.ts codex',
      timeout: 300,
    }),
    "sha256:76d666b593a68b104dfce95ef84ca4407220e38f73c22c3c25cac2054817b2fa",
  );

  const sampleToml = [
    '[projects."/home/test/app"]',
    'trust_level = "trusted"',
    "",
    '[hooks.state."/home/test/.codex/hooks.json:pre_tool_use:0:0"]',
    'trusted_hash = "sha256:stale"',
    "",
    '[hooks.state."/home/test/app/.codex/hooks.json:stop:0:0"]',
    'trusted_hash = "sha256:keepme"',
    "",
  ].join("\n");

  const updated = syncCodexConfigTrustedHashes(sampleToml, "/home/test/.codex/hooks.json", {
    PreToolUse: [
      {
        matcher: ".*",
        hooks: [
          {
            type: "command",
            command: 'node "/home/clydeedgar/dev/skills/hooks/rule-gate.mjs"',
            timeout: 10,
          },
        ],
      },
    ],
  });

  assert.match(
    updated,
    /trusted_hash = "sha256:93640367ba533efde48894505d54819f3a8f1d4e4b19d908f82fdae376d40d4b"/,
  );
  assert.match(updated, /trusted_hash = "sha256:keepme"/);
  assert.doesNotMatch(updated, /sha256:stale/);
});
