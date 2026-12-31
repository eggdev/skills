import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  discoverSkills,
  installAllGlobal,
  installSkill,
  secondaryTargets,
  syncAntigravitySurface,
} from "./equip.mjs";
import { parseFrontmatter } from "../hooks/rule-gate.mjs";

function makeTempSkill(root, name = "demo-skill") {
  const dir = path.join(root, "repo", "skills", name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: demo\n---\n`);
  return { name, dir, description: "demo" };
}

test("global install links ~/.agents, ~/.claude, ~/.codex, and ~/.gemini/config/skills and is idempotent", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "equip-test-"));
  try {
    const home = path.join(tmp, "home");
    const skill = makeTempSkill(tmp);
    const scope = { kind: "link", dir: path.join(home, ".agents", "skills") };

    const first = installSkill(skill, scope, { home });
    assert.equal(first.status, "linked");
    assert.deepEqual(first.blocked, []);
    assert.deepEqual(first.linked, [".claude", ".codex", "antigravity"]);

    const agentsLink = path.join(home, ".agents", "skills", skill.name);
    const claudeLink = path.join(home, ".claude", "skills", skill.name);
    const codexLink = path.join(home, ".codex", "skills", skill.name);
    const agyLink = path.join(home, ".gemini", "config", "skills", skill.name);

    assert.equal(fs.readlinkSync(agentsLink), skill.dir);
    assert.equal(fs.readlinkSync(claudeLink), `../../.agents/skills/${skill.name}`);
    assert.equal(fs.readlinkSync(codexLink), `../../.agents/skills/${skill.name}`);
    assert.equal(fs.readlinkSync(agyLink), `../../../.agents/skills/${skill.name}`);

    for (const dir of [agentsLink, claudeLink, codexLink, agyLink]) {
      assert.ok(fs.existsSync(path.join(dir, "SKILL.md")), `${dir} resolves to SKILL.md`);
    }

    const second = installSkill(skill, scope, { home });
    assert.equal(second.status, "unchanged");
    assert.deepEqual(second.blocked, []);
    assert.deepEqual(second.linked, [".claude", ".codex", "antigravity"]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("blocked non-symlink in one secondary target is reported without skipping other targets", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "equip-test-"));
  try {
    const home = path.join(tmp, "home");
    const skill = makeTempSkill(tmp);
    const scope = { kind: "link", dir: path.join(home, ".agents", "skills") };

    const codexDir = path.join(home, ".codex", "skills", skill.name);
    fs.mkdirSync(codexDir, { recursive: true });
    fs.writeFileSync(path.join(codexDir, "keep.txt"), "user data");

    const res = installSkill(skill, scope, { home });
    assert.equal(res.status, "linked");
    assert.deepEqual(res.linked, [".claude", "antigravity"]);
    assert.deepEqual(res.blocked, [`~/.codex/skills/${skill.name}`]);

    assert.ok(!fs.lstatSync(codexDir).isSymbolicLink());
    assert.equal(fs.readFileSync(path.join(codexDir, "keep.txt"), "utf8"), "user data");

    const claudeLink = path.join(home, ".claude", "skills", skill.name);
    const agyLink = path.join(home, ".gemini", "config", "skills", skill.name);
    assert.equal(fs.readlinkSync(claudeLink), `../../.agents/skills/${skill.name}`);
    assert.equal(fs.readlinkSync(agyLink), `../../../.agents/skills/${skill.name}`);
    assert.ok(fs.existsSync(path.join(claudeLink, "SKILL.md")));
    assert.ok(fs.existsSync(path.join(agyLink, "SKILL.md")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("project install copies into <proot>/.agents/skills and links only <proot>/.claude/skills", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "equip-test-"));
  try {
    const home = path.join(tmp, "home");
    const proot = path.join(tmp, "project");
    const skill = makeTempSkill(tmp);
    const scope = { kind: "copy", dir: path.join(proot, ".agents", "skills") };

    assert.deepEqual(secondaryTargets("copy", { home, proot }), [
      { label: ".claude", dir: path.join(proot, ".claude", "skills") },
    ]);

    const res = installSkill(skill, scope, { home, proot });
    assert.equal(res.status, "copied");
    assert.deepEqual(res.linked, [".claude"]);
    assert.deepEqual(res.blocked, []);

    const copied = path.join(proot, ".agents", "skills", skill.name);
    const claudeLink = path.join(proot, ".claude", "skills", skill.name);
    assert.ok(!fs.lstatSync(copied).isSymbolicLink());
    assert.ok(fs.existsSync(path.join(copied, "SKILL.md")));
    assert.equal(fs.readlinkSync(claudeLink), `../../.agents/skills/${skill.name}`);
    assert.ok(fs.existsSync(path.join(claudeLink, "SKILL.md")));

    assert.ok(!fs.existsSync(path.join(proot, ".codex")));
    assert.ok(!fs.existsSync(path.join(proot, ".gemini")));
    assert.ok(!fs.existsSync(home));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("installAllGlobal installs every discovered skill across all global harness targets", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "equip-all-"));
  try {
    const home = path.join(tmp, "home");
    const customSkillsDir = path.join(tmp, "repo", "skills");
    for (const name of ["alpha-skill", "beta-skill"]) {
      const dir = path.join(customSkillsDir, name);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: test\n---\n`);
    }
    const results = installAllGlobal({ home, skillsDir: customSkillsDir });
    assert.equal(results.length, 2);
    for (const name of ["alpha-skill", "beta-skill"]) {
      assert.ok(fs.existsSync(path.join(home, ".agents", "skills", name, "SKILL.md")));
      assert.ok(fs.existsSync(path.join(home, ".claude", "skills", name, "SKILL.md")));
      assert.ok(fs.existsSync(path.join(home, ".codex", "skills", name, "SKILL.md")));
      assert.ok(fs.existsSync(path.join(home, ".gemini", "config", "skills", name, "SKILL.md")));
    }

    // Create stale skills + a stale non-symlink copy of alpha-skill, and verify prune: true replaces & removes them cleanly
    fs.rmSync(path.join(home, ".agents", "skills", "alpha-skill"), { recursive: true, force: true });
    fs.mkdirSync(path.join(home, ".agents", "skills", "alpha-skill"), { recursive: true });
    fs.writeFileSync(path.join(home, ".agents", "skills", "alpha-skill", "SKILL.md"), "stale copy");
    fs.mkdirSync(path.join(home, ".agents", "skills", "retired-skill"), { recursive: true });
    fs.mkdirSync(path.join(home, ".pi", "agent", "skills", "emil-old"), { recursive: true });
    const prunedOut = installAllGlobal({ home, skillsDir: customSkillsDir, prune: true });
    assert.equal(prunedOut.results.length, 2);
    assert.ok(fs.lstatSync(path.join(home, ".agents", "skills", "alpha-skill")).isSymbolicLink());
    assert.ok(prunedOut.pruned.includes("~/.agents/skills/retired-skill"));
    assert.ok(prunedOut.pruned.includes("~/.pi/agent/skills/emil-old"));
    assert.ok(!fs.existsSync(path.join(home, ".agents", "skills", "retired-skill")));
    assert.ok(!fs.existsSync(path.join(home, ".pi", "agent", "skills", "emil-old")));
    assert.ok(fs.existsSync(path.join(home, ".agents", "skills", "alpha-skill", "SKILL.md")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("prune + syncAntigravitySurface migrates legacy ~/.gemini/antigravity/skills, cleans aux dirs, wires T3 skills.json, and never traverses symlinks", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "equip-agy-"));
  try {
    const home = path.join(tmp, "home");
    const customSkillsDir = path.join(tmp, "repo", "skills");
    for (const name of ["alpha-skill", "emil-get-creative"]) {
      const dir = path.join(customSkillsDir, name);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: test\n---\n`);
    }

    // Seed stale standalone copies in legacy Antigravity IDE and auxiliary CLI dirs, plus a T3 profile config dir.
    const legacySkillCopy = path.join(home, ".gemini", "antigravity", "skills", "emil-get-creative");
    fs.mkdirSync(legacySkillCopy, { recursive: true });
    fs.writeFileSync(
      path.join(legacySkillCopy, "SKILL.md"),
      "---\nname: emil-get-creative\ndescription: stale\ndisable-model-invocation: true\n---\n",
    );
    fs.mkdirSync(path.join(home, ".gemini", "antigravity", "skills", "stale-only"), { recursive: true });
    fs.mkdirSync(path.join(home, ".gemini", "skills", "cli-stale"), { recursive: true });
    fs.mkdirSync(path.join(home, ".gemini", "antigravity-cli", "skills", "agy-cli-stale"), { recursive: true });

    const t3CfgDir = path.join(
      home,
      ".t3",
      "userdata",
      "providers",
      "antigravity",
      "ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32",
      "config",
    );
    fs.mkdirSync(t3CfgDir, { recursive: true });

    const first = installAllGlobal({ home, skillsDir: customSkillsDir, prune: true });
    assert.equal(first.results.length, 2);
    assert.ok(first.pruned.includes("~/.gemini/antigravity/skills/emil-get-creative"));
    assert.ok(first.pruned.includes("~/.gemini/antigravity/skills/stale-only"));
    assert.ok(first.pruned.includes("~/.gemini/skills/cli-stale"));
    assert.ok(first.pruned.includes("~/.gemini/antigravity-cli/skills/agy-cli-stale"));

    // Empty aux dirs were removed; legacy ~/.gemini/antigravity/skills was migrated to ../config/skills symlink.
    assert.ok(!fs.existsSync(path.join(home, ".gemini", "skills")));
    assert.ok(!fs.existsSync(path.join(home, ".gemini", "antigravity-cli", "skills")));
    const legacySkillsLink = path.join(home, ".gemini", "antigravity", "skills");
    assert.ok(fs.lstatSync(legacySkillsLink).isSymbolicLink());
    assert.equal(fs.readlinkSync(legacySkillsLink), "../config/skills");
    assert.ok(fs.existsSync(path.join(legacySkillsLink, "emil-get-creative", "SKILL.md")));
    assert.ok(
      !fs
        .readFileSync(path.join(legacySkillsLink, "emil-get-creative", "SKILL.md"), "utf8")
        .includes("disable-model-invocation"),
    );

    // T3 Antigravity provider profile config/skills.json matches T3's canonical byte format.
    const t3SkillsJson = path.join(t3CfgDir, "skills.json");
    assert.equal(
      fs.readFileSync(t3SkillsJson, "utf8"),
      JSON.stringify({ entries: [{ path: path.join(home, ".gemini", "config", "skills") }] }) + "\n",
    );

    // Second idempotent prune run MUST NOT traverse ~/.gemini/antigravity/skills -> ../config/skills and delete live skills!
    const second = installAllGlobal({ home, skillsDir: customSkillsDir, prune: true });
    assert.deepEqual(second.pruned, []);
    assert.ok(fs.existsSync(path.join(home, ".gemini", "config", "skills", "alpha-skill", "SKILL.md")));
    assert.ok(fs.existsSync(path.join(home, ".gemini", "config", "skills", "emil-get-creative", "SKILL.md")));
    assert.equal(syncAntigravitySurface({ home, force: true }).legacyIdeSkills, "unchanged");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

const YAML_NON_STRING_PLAIN_RE =
  /^(?:null|Null|NULL|~|true|True|TRUE|false|False|FALSE|y|Y|yes|Yes|YES|n|N|no|No|NO|on|On|ON|off|Off|OFF|[+-]?[0-9][0-9_]*|[+-]?0o[0-7_]+|[+-]?0x[0-9a-fA-F_]+|[+-]?0b[01_]+|[+-]?(?:[0-9][0-9_]*\.[0-9_]*|\.[0-9][0-9_]*)(?:[eE][+-]?[0-9_]+)?|[+-]?[0-9][0-9_]*[eE][+-]?[0-9_]+|[+-]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN)|[+-]?[0-9][0-9_]*(?::[0-5]?[0-9])+(?:\.[0-9_]*)?|\d{4}-\d{1,2}-\d{1,2}(?:[Tt \t].*)?)$/;

function validateSkillFrontmatter(raw, expectedName) {
  const match = raw.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  assert.ok(match, `${expectedName}: missing YAML frontmatter block`);
  const header = match[1];
  assert.ok(header.length > 0, `${expectedName}: empty frontmatter`);
  const seenKeys = new Set();
  for (const [idx, line] of header.split("\n").entries()) {
    const kv = line.match(/^([a-z][a-z0-9-]*):[ \t]+(.+)$/);
    assert.ok(
      kv,
      `${expectedName}: frontmatter line ${idx + 1} must be a single-line 'key: value' entry (got ${JSON.stringify(line)})`,
    );
    const key = kv[1];
    assert.ok(!seenKeys.has(key), `${expectedName}: duplicate frontmatter key '${key}'`);
    seenKeys.add(key);
    const rawVal = kv[2].trim();
    assert.ok(rawVal.length > 0, `${expectedName}: frontmatter '${key}' must not be empty`);
    if (rawVal.startsWith('"')) {
      let parsed;
      try {
        parsed = JSON.parse(rawVal);
      } catch {
        assert.fail(`${expectedName}: frontmatter '${key}' must be a valid single-line double-quoted string`);
      }
      assert.ok(
        typeof parsed === "string" && !/[\r\n]/.test(parsed),
        `${expectedName}: frontmatter '${key}' double-quoted value must be a single-line string`,
      );
    } else if (rawVal.startsWith("'")) {
      assert.ok(
        /^'(?:[^']|'')*'$/.test(rawVal),
        `${expectedName}: frontmatter '${key}' must be a valid single-line single-quoted string`,
      );
    } else {
      assert.ok(
        !/^[>|&*!%@`'"\[\]{}#,\-?:]/.test(rawVal),
        `${expectedName}: frontmatter '${key}' must be a plain scalar without YAML block, anchor, tag, collection, or comment indicators`,
      );
      assert.ok(
        !/\s#/.test(rawVal),
        `${expectedName}: frontmatter '${key}' unquoted scalar must not contain an inline YAML '# ' comment`,
      );
      assert.ok(
        !/:\s|:$/.test(rawVal),
        `${expectedName}: frontmatter '${key}' unquoted scalar must be quoted when containing ': '`,
      );
      assert.ok(
        !YAML_NON_STRING_PLAIN_RE.test(rawVal),
        `${expectedName}: frontmatter '${key}' unquoted scalar resolves to a non-string YAML type; quote it if literal`,
      );
    }
  }
  assert.ok(seenKeys.has("name") && seenKeys.has("description"), `${expectedName}: missing required name/description`);
  const { meta } = parseFrontmatter(raw);
  assert.equal(meta.name, expectedName, `${expectedName}: frontmatter name must match directory`);
  assert.ok(
    typeof meta.description === "string" &&
      meta.description.length > 0 &&
      meta.description.length <= 180 &&
      !meta.description.includes("\n"),
    `${expectedName}: description must be a single line of 1..180 chars (got ${String(meta.description).length})`,
  );
}

test("every checked-in skill has a matching name and single-line description <= 180 chars", () => {
  const repoSkillsDir = path.join(path.dirname(import.meta.dirname), "skills");
  const skills = discoverSkills(repoSkillsDir);
  assert.ok(skills.length > 0, "expected at least one checked-in skill");
  for (const skill of skills) {
    const raw = fs.readFileSync(path.join(skill.dir, "SKILL.md"), "utf8");
    validateSkillFrontmatter(raw, skill.name);
  }
});

test("validateSkillFrontmatter rejects block scalars, anchors, comments, wrapped lines, overlong descriptions, and name mismatches", () => {
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: >\n  folded multiline text\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: > # comment\n\n  indented text\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: |\n  literal multiline text\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: &desc > # comment\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: &desc plain text\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: # only a comment\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: hello # inline comment\n---\n", "demo"),
    /inline YAML/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: !!str hello\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: null\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: ~\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 123\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 0800\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: -0800\n---\n", "demo"),
    /plain scalar/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 00.5\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 3.14\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 0x1a\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: .inf\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: yes\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 2026-12-30\n---\n", "demo"),
    /non-string YAML type/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: first\ndescription: second\n---\n", "demo"),
    /duplicate frontmatter key/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\nname: demo\ndescription: ok\n---\n", "demo"),
    /duplicate frontmatter key/,
  );
  assert.throws(
    () => validateSkillFrontmatter('---\nname: demo\ndescription: "ok" # trailing comment\n---\n', "demo"),
    /double-quoted string/,
  );
  assert.throws(
    () => validateSkillFrontmatter('---\nname: demo\ndescription: "unclosed\n---\n', "demo"),
    /double-quoted string/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: 'unclosed\n---\n", "demo"),
    /single-quoted string/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: foo: bar\n---\n", "demo"),
    /quoted when containing/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: demo\ndescription: first line\n  continuation line\n---\n", "demo"),
    /single-line 'key: value'/,
  );
  assert.throws(
    () => validateSkillFrontmatter(`---\nname: demo\ndescription: "${"a".repeat(181)}"\n---\n`, "demo"),
    /1\.\.180 chars/,
  );
  assert.throws(
    () => validateSkillFrontmatter("---\nname: wrong\ndescription: ok\n---\n", "demo"),
    /must match directory/,
  );
});
