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
import {
  computeCodexHookTrustedHash,
  runInstallHooks,
  syncCodexConfigTrustedHashes,
} from "./install.mjs";
import piRuleGate from "./pi-rule-gate.mjs";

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
  assert.equal(rules.find((r) => r.name === "no-lint-suppressions").tier, "block");
  assert.equal(rules.find((r) => r.name === "react-no-unnecessary-effects").tier, "nudge");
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

test("no-lint-suppressions: blocks line-level suppressions without https:// URL at PreToolUse across Antigravity, Claude Code, and Codex with zero collision against no-unlinked-suppressions", () => {
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_RULES_DIR = rulesDir;
  try {
    const blockedCases = [
      ["src/a.ts", fx("// ", "eslint-disable-next-line no-console"), /Root-cause fix for `eslint-disable-next-line`/],
      ["src/a.tsx", fx("\x2f* ", "eslint-disable-next-line no-console *\x2f"), /Root-cause fix for `eslint-disable-next-line`/],
      ["src/a.js", fx("const x = 1; // ", "eslint-disable-line no-unused-vars"), /Root-cause fix for `eslint-disable-next-line`/],
      ["src/a.py", fx("x = 1  #", " type: ignore[assignment]"), /Root-cause fix for `type: ignore`/],
      ["src/a.py", fx("import os  #", " noqa: F401"), /Root-cause fix for `noqa`/],
      ["src/a.rb", fx("#", " rubocop:disable Metrics/MethodLength"), /Root-cause fix for `rubocop:disable`/],
      ["src/a.go", fx("return nil //", "nolint:errcheck"), /Root-cause fix for `nolint`/],
      ["src/a.rs", fx("#", "[allow(dead_code)]"), /Root-cause fix for Rust `allow\(\.\.\.\)`/],
    ];
    for (const [filePath, snippet, expectedHint] of blockedCases) {
      // Zero double-firing with no-unlinked-suppressions
      const targets = normalizeToolCall("edit_file", { Path: filePath, Replacement: snippet });
      const hits = evaluate(rules, "PreToolUse", targets);
      assert.equal(hits.length, 1, `Expected exactly 1 rule hit for ${filePath}: ${snippet}`);
      assert.equal(hits[0].rule.name, "no-lint-suppressions");

      // Antigravity PreToolUse deny
      const agyOut = runHook({
        hookEventName: "PreToolUse",
        conversationId: "conv-lint-supp",
        toolCall: { id: "t-ls", name: "edit_file", args: { Path: filePath, Replacement: snippet } },
      });
      assert.equal(agyOut.decision, "deny", `Expected Antigravity deny for ${filePath}: ${snippet}`);
      assert.match(agyOut.reason, /no-lint-suppressions/);
      assert.match(agyOut.reason, expectedHint);

      // Claude Code PreToolUse deny
      const claudeOut = runHook({
        hook_event_name: "PreToolUse",
        session_id: "sess-lint-supp",
        tool_name: "Edit",
        tool_input: { file_path: filePath, new_string: snippet },
      });
      assert.equal(claudeOut.hookSpecificOutput.permissionDecision, "deny");
      assert.match(claudeOut.hookSpecificOutput.permissionDecisionReason, /no-lint-suppressions/);
    }

    // Codex apply_patch PreToolUse deny
    const patch = [
      "*** Begin Patch",
      "*** Update File: src/app.py",
      "@@",
      fx("+x = 1  #", " noqa: E402"),
      "*** End Patch",
    ].join("\n");
    const codexOut = runHook({
      hook_event_name: "PreToolUse",
      session_id: "sess-codex-lint",
      tool_name: "apply_patch",
      tool_input: { input: patch },
    });
    assert.equal(codexOut.hookSpecificOutput.permissionDecision, "deny");
    assert.match(codexOut.hookSpecificOutput.permissionDecisionReason, /no-lint-suppressions/);

    // File-wide /* eslint-disable */ fires ONLY no-unlinked-suppressions (no collision)
    const fileWideTargets = normalizeToolCall("write_file", {
      Path: "src/wide.ts",
      Content: fx("\x2f* ", "eslint-disable *\x2f\nexport const v = 1;"),
    });
    const wideHits = evaluate(rules, "PreToolUse", fileWideTargets);
    assert.equal(wideHits.length, 1);
    assert.equal(wideHits[0].rule.name, "no-unlinked-suppressions");

    // Linked suppressions and non-comment code are allowed
    const allowedCases = [
      ["src/a.ts", fx("// ", "eslint-disable-next-line no-console -- https://github.com/org/repo/issues/1")],
      ["src/a.py", fx("x = 1  #", " noqa: E402 https://github.com/org/repo/issues/2")],
      ["src/a.rs", fx("#", "[allow(dead_code)] // https://github.com/org/repo/issues/3")],
      ["src/a.ts", "const cfg = { type: ignore };"],
    ];
    for (const [filePath, snippet] of allowedCases) {
      const targets = normalizeToolCall("edit_file", { Path: filePath, Replacement: snippet });
      assert.equal(evaluate(rules, "PreToolUse", targets).length, 0, `Expected allow for ${filePath}: ${snippet}`);
    }
  } finally {
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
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

test("antigravity: PostToolUse preserves tool output ({}), logs telemetry, and relays nudge via PreInvocation injectSteps", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-post-${process.pid}.jsonl`);
  const prevLog = process.env.RULE_GATE_LOG_PATH;
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_LOG_PATH = tmpLog;
  process.env.RULE_GATE_RULES_DIR = rulesDir;
  const convId = `conv-post-${process.pid}-${Date.now()}`;
  try {
    // Clean PreInvocation with no queued nudges returns {}
    assert.deepEqual(runHook({ hookEventName: "PreInvocation", conversationId: convId, invocationNum: 0 }), {});

    const postOut = runHook({
      hookEventName: "PostToolUse",
      conversationId: convId,
      toolCall: {
        id: "t4",
        name: "edit_file",
        args: { Path: "src/Widget.tsx", Replacement: "useEffect(() => { setCount(1); }, [props]);" },
      },
    });
    assert.deepEqual(postOut, {});
    assert.ok(fs.existsSync(tmpLog));
    const entry = JSON.parse(fs.readFileSync(tmpLog, "utf8").trim());
    assert.equal(entry.rule, "react-no-unnecessary-effects");
    assert.equal(entry.phase, "PostToolUse");

    // Next PreInvocation injects the queued nudge as a systemMessage without clobbering tool output
    const preInvOut = runHook({
      hookEventName: "PreInvocation",
      conversationId: convId,
      invocationNum: 1,
    });
    assert.deepEqual(Object.keys(preInvOut), ["injectSteps"]);
    assert.equal(preInvOut.injectSteps.length, 1);
    const msg = preInvOut.injectSteps[0].systemMessage.systemMessage;
    assert.match(msg, /react-no-unnecessary-effects/);
    assert.match(msg, /src\/Widget\.tsx/);

    // Subsequent PreInvocation has drained the queue and returns {}
    assert.deepEqual(runHook({ hookEventName: "PreInvocation", conversationId: convId, invocationNum: 2 }), {});
  } finally {
    fs.rmSync(tmpLog, { force: true });
    process.env.RULE_GATE_LOG_PATH = prevLog;
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
});

test("install hooks: wires Antigravity PreToolUse, PostToolUse, and PreInvocation into hooks.json", () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "rule-gate-install-"));
  try {
    runInstallHooks({ customHome: tmpHome });
    const agyHooks = JSON.parse(
      fs.readFileSync(path.join(tmpHome, ".gemini", "config", "hooks.json"), "utf8"),
    );
    assert.ok(Array.isArray(agyHooks["rule-gate"].PreToolUse));
    assert.ok(Array.isArray(agyHooks["rule-gate"].PostToolUse));
    assert.ok(Array.isArray(agyHooks["rule-gate"].PreInvocation));
    assert.match(agyHooks["rule-gate"].PreInvocation[0].command, /rule-gate\.mjs/);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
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

test("process integration E2E: two-step Antigravity turn relays PostToolUse nudge to PreInvocation and blocks unlinked suppressions at PreToolUse", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-e2e-${process.pid}-${Date.now()}.jsonl`);
  const convId = `conv-e2e-${process.pid}-${Date.now()}`;
  const hookScript = path.join(repoRoot, "hooks", "rule-gate.mjs");
  const env = {
    ...process.env,
    RULE_GATE_RULES_DIR: rulesDir,
    RULE_GATE_LOG_PATH: tmpLog,
    RULE_GATE_DISABLE: "0",
  };

  try {
    // Step 1: Antigravity PostToolUse triggers a nudge rule -> preserves tool output ({}) and queues nudge on disk
    const postRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hookEventName: "PostToolUse",
        conversationId: convId,
        toolCall: {
          id: "tc-post-1",
          name: "edit_file",
          args: {
            Path: "src/Dashboard.tsx",
            Replacement: "useEffect(() => { setTotal(items.length); }, [items]);",
          },
        },
      }),
      env,
      encoding: "utf8",
    });
    assert.deepEqual(JSON.parse(postRaw), {});

    // Step 2: Subsequent Antigravity PreInvocation subprocess consumes and emits the queued nudge
    const preInvRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hookEventName: "PreInvocation",
        conversationId: convId,
        invocationNum: 1,
      }),
      env,
      encoding: "utf8",
    });
    const preInvOut = JSON.parse(preInvRaw);
    assert.deepEqual(Object.keys(preInvOut), ["injectSteps"]);
    assert.equal(preInvOut.injectSteps.length, 1);
    const nudgeMsg = preInvOut.injectSteps[0].systemMessage.systemMessage;
    assert.match(nudgeMsg, /react-no-unnecessary-effects/);
    assert.match(nudgeMsg, /src\/Dashboard\.tsx/);

    // Step 3: Next PreInvocation sees an empty queue (consumed once)
    const drainedRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hookEventName: "PreInvocation",
        conversationId: convId,
        invocationNum: 2,
      }),
      env,
      encoding: "utf8",
    });
    assert.deepEqual(JSON.parse(drainedRaw), {});

    // Step 4: Antigravity PreToolUse subprocess blocks an unlinked suppression with deny + root-cause hint
    const agyDenyRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hookEventName: "PreToolUse",
        conversationId: convId,
        toolCall: {
          id: "tc-pre-1",
          name: "write_file",
          args: {
            Path: "src/unsafe.ts",
            Content: fx("// ", "@ts-ignore\nexport const v = 1;"),
          },
        },
      }),
      env,
      encoding: "utf8",
    });
    const agyDenyOut = JSON.parse(agyDenyRaw);
    assert.equal(agyDenyOut.decision, "deny");
    assert.match(agyDenyOut.reason, /no-unlinked-suppressions/);
    assert.match(agyDenyOut.reason, /Root-cause fix for `@ts-ignore`/);

    // Step 5: Claude/Codex PostToolUse subprocess returns decision: "block" for nudge rules,
    // and PreToolUse denies unlinked line-level lint suppressions.
    const claudePostRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hook_event_name: "PostToolUse",
        session_id: `sess-${convId}`,
        tool_name: "Edit",
        tool_input: {
          file_path: "src/Card.tsx",
          new_string: "useEffect(() => { setOpen(true); }, [active]);",
        },
      }),
      env,
      encoding: "utf8",
    });
    const claudePostOut = JSON.parse(claudePostRaw);
    assert.equal(claudePostOut.decision, "block");
    assert.match(claudePostOut.reason, /react-no-unnecessary-effects/);

    const claudePreRaw = execFileSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        hook_event_name: "PreToolUse",
        session_id: `sess-${convId}`,
        tool_name: "Edit",
        tool_input: {
          file_path: "src/app.ts",
          new_string: fx("// ", "eslint-disable-next-line no-console"),
        },
      }),
      env,
      encoding: "utf8",
    });
    const claudePreOut = JSON.parse(claudePreRaw);
    assert.equal(claudePreOut.hookSpecificOutput.permissionDecision, "deny");
    assert.match(claudePreOut.hookSpecificOutput.permissionDecisionReason, /no-lint-suppressions/);

    const hits = fs.readFileSync(tmpLog, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(hits.length, 4);
  } finally {
    fs.rmSync(tmpLog, { force: true });
    fs.rmSync(path.join(os.tmpdir(), "rule-gate", `${convId}.json`), { force: true });
    fs.rmSync(path.join(os.tmpdir(), "rule-gate", `pending-${convId}.json`), { force: true });
    fs.rmSync(path.join(os.tmpdir(), "rule-gate", `sess-${convId}.json`), { force: true });
  }
});

test("pi extension: enforces PreToolUse block and PostToolUse nudge for Pi bash/edit/write tools and is wired by install.mjs", () => {
  const tmpLog = path.join(os.tmpdir(), `rule-gate-pi-${process.pid}-${Date.now()}.jsonl`);
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "rule-gate-pi-home-"));
  const prevLog = process.env.RULE_GATE_LOG_PATH;
  const prevDir = process.env.RULE_GATE_RULES_DIR;
  process.env.RULE_GATE_LOG_PATH = tmpLog;
  process.env.RULE_GATE_RULES_DIR = rulesDir;

  const handlers = new Map();
  const fakePi = {
    on(eventName, fn) {
      handlers.set(eventName, fn);
    },
  };
  const sessionId = `pi-sess-${process.pid}-${Date.now()}`;
  const ctx = {
    cwd: repoRoot,
    sessionManager: { getSessionId: () => sessionId },
  };

  try {
    piRuleGate(fakePi);
    assert.ok(handlers.has("tool_call"));
    assert.ok(handlers.has("tool_result"));

    // 1. Pi `edit` tool (edits[].newText) with unlinked suppression is blocked
    const editBlocked = handlers.get("tool_call")(
      {
        toolName: "edit",
        input: {
          path: "src/service.ts",
          edits: [{ oldText: "x", newText: fx("// ", "@ts-ignore\nconst a = 1;") }],
        },
      },
      ctx,
    );
    assert.equal(editBlocked?.block, true);
    assert.match(editBlocked?.reason, /no-unlinked-suppressions/);

    // 2. Pi lowercase `bash` tool with git push --force is blocked
    const bashBlocked = handlers.get("tool_call")(
      {
        toolName: "bash",
        input: { command: "git push origin main --force" },
      },
      ctx,
    );
    assert.equal(bashBlocked?.block, true);
    assert.match(bashBlocked?.reason, /no-git-bypass/);

    // 3. Clean Pi `write` tool is allowed (returns undefined)
    const cleanAllowed = handlers.get("tool_call")(
      {
        toolName: "write",
        input: { path: "src/clean.ts", content: "export const ok = true;\n" },
      },
      ctx,
    );
    assert.equal(cleanAllowed, undefined);

    // 4. Pi `tool_result` appends nudge without wiping existing tool output
    const nudged = handlers.get("tool_result")(
      {
        toolName: "edit",
        input: {
          path: "src/Panel.tsx",
          edits: [{ oldText: "a", newText: "useEffect(() => { setX(1); }, [props]);" }],
        },
        content: [{ type: "text", text: "Updated src/Panel.tsx" }],
      },
      ctx,
    );
    assert.equal(nudged?.content?.length, 2);
    assert.equal(nudged.content[0].text, "Updated src/Panel.tsx");
    assert.match(nudged.content[1].text, /react-no-unnecessary-effects/);

    // 5. Telemetry logged with harness: "pi"
    const hits = fs.readFileSync(tmpLog, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    assert.equal(hits.length, 3);
    assert.ok(hits.every((h) => h.harness === "pi"));

    // 6. hooks/install.mjs writes managed ~/.pi/agent/extensions/rule-gate.js -> hooks/pi-rule-gate.mjs
    runInstallHooks({ customHome: tmpHome });
    const piShim = path.join(tmpHome, ".pi", "agent", "extensions", "rule-gate.js");
    const shimSrc = fs.readFileSync(piShim, "utf8");
    assert.match(shimSrc, /Managed by eggdev\/skills hooks\/install\.mjs/);
    assert.ok(shimSrc.includes(path.join(repoRoot, "hooks", "pi-rule-gate.mjs")));
  } finally {
    fs.rmSync(tmpLog, { force: true });
    fs.rmSync(tmpHome, { recursive: true, force: true });
    fs.rmSync(path.join(os.tmpdir(), "rule-gate", `${sessionId}.json`), { force: true });
    process.env.RULE_GATE_LOG_PATH = prevLog;
    if (prevDir === undefined) delete process.env.RULE_GATE_RULES_DIR;
    else process.env.RULE_GATE_RULES_DIR = prevDir;
  }
});
