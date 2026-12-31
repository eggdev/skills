#!/usr/bin/env node
// equip: interactive installer for this repository's skills.
// Global scopes symlink (this repo stays the source of truth); the project
// scope copies real files so collaborators and CI get them from that repo.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as p from "@clack/prompts";
import { parseFrontmatter } from "../hooks/rule-gate.mjs";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const skillsDir = path.join(repoRoot, "skills");

const COPY_EXCLUDE = /(^|\/)(\.DS_Store|__pycache__|.*\.pyc)$/;

export function installAllGlobal(opts = {}) {
  const home = opts.home || os.homedir();
  const sDir = opts.skillsDir || skillsDir;
  const force = Boolean(opts.prune || opts.force);
  const skills = discoverSkills(sDir);
  const scope = { kind: "link", dir: path.join(home, ".agents", "skills") };
  const results = [];
  for (const skill of skills) {
    results.push({ skill: skill.name, ...installSkill(skill, scope, { home, force }) });
  }
  if (opts.prune) {
    const keep = new Set(skills.map((s) => s.name));
    const pruned = pruneGlobalSkills({ home, keep });
    syncAntigravitySurface({ home, force });
    return { results, pruned };
  }
  syncAntigravitySurface({ home, force });
  return results;
}

function statFollowingLinks(target) {
  try {
    return fs.statSync(target);
  } catch {
    return null;
  }
}

// Wires legacy Antigravity IDE (~/.gemini/antigravity/skills) and T3 Code
// Antigravity provider profiles (~/.t3/userdata/providers/antigravity/*/config/skills.json)
// to the canonical ~/.gemini/config/skills directory without duplicate copies.
export function syncAntigravitySurface({ home = os.homedir(), force = false } = {}) {
  const canonicalSkillsDir = path.join(home, ".gemini", "config", "skills");
  const legacyIdeRoot = path.join(home, ".gemini", "antigravity");
  const wired = { legacyIdeSkills: null, t3Profiles: [] };

  let legacyRootStat = null;
  try {
    legacyRootStat = fs.lstatSync(legacyIdeRoot);
  } catch {
    /* absent */
  }
  if (legacyRootStat?.isDirectory() && statFollowingLinks(canonicalSkillsDir)?.isDirectory()) {
    const legacySkillsPath = path.join(legacyIdeRoot, "skills");
    wired.legacyIdeSkills = installLink("../config/skills", legacySkillsPath, { force });
  }

  const t3AgyRoot = path.join(home, ".t3", "userdata", "providers", "antigravity");
  let profileEntries = [];
  try {
    profileEntries = fs.readdirSync(t3AgyRoot).sort();
  } catch {
    return wired;
  }
  const entries = [];
  if (statFollowingLinks(canonicalSkillsDir)?.isDirectory()) {
    entries.push({ path: canonicalSkillsDir });
  }
  const cliSkillsDir = path.join(home, ".gemini", "antigravity-cli", "skills");
  if (statFollowingLinks(cliSkillsDir)?.isDirectory()) {
    entries.push({ path: cliSkillsDir });
  }
  const globalManifest = path.join(home, ".gemini", "config", "skills.json");
  const inherits = statFollowingLinks(globalManifest)?.isFile() ? [{ path: globalManifest }] : [];
  if (entries.length === 0 && inherits.length === 0) return wired;

  const expectedJson =
    JSON.stringify({
      ...(inherits.length > 0 ? { inherits } : {}),
      ...(entries.length > 0 ? { entries } : {}),
    }) + "\n";

  for (const entry of profileEntries) {
    const cfgDir = path.join(t3AgyRoot, entry, "config");
    if (!statFollowingLinks(cfgDir)?.isDirectory()) continue;
    const manifestPath = path.join(cfgDir, "skills.json");
    let st = null;
    try {
      st = fs.lstatSync(manifestPath);
    } catch {
      /* absent */
    }
    if (st?.isSymbolicLink()) continue;
    let current = null;
    if (st?.isFile()) {
      try {
        current = fs.readFileSync(manifestPath, "utf8");
      } catch {
        /* rewrite below */
      }
    }
    if (current !== expectedJson) {
      fs.writeFileSync(manifestPath, expectedJson, { mode: 0o600 });
    }
    wired.t3Profiles.push(shortPath(manifestPath, home));
  }
  return wired;
}

export function pruneGlobalSkills({ home = os.homedir(), keep = new Set() } = {}) {
  const pruned = [];
  const dirs = [
    { dir: path.join(home, ".agents", "skills"), aux: false },
    { dir: path.join(home, ".claude", "skills"), aux: false },
    { dir: path.join(home, ".codex", "skills"), aux: false },
    { dir: path.join(home, ".gemini", "config", "skills"), aux: false },
    { dir: path.join(home, ".gemini", "antigravity", "skills"), aux: true },
    { dir: path.join(home, ".gemini", "antigravity-cli", "skills"), aux: true },
    { dir: path.join(home, ".gemini", "skills"), aux: true },
    { dir: path.join(home, ".pi", "agent", "skills"), aux: true },
  ];
  for (const { dir, aux } of dirs) {
    let st = null;
    try {
      st = fs.lstatSync(dir);
    } catch {
      continue;
    }
    // Never traverse a directory-level symlink (such as ~/.gemini/antigravity/skills -> ../config/skills).
    if (st.isSymbolicLink()) {
      if (aux && !statFollowingLinks(dir)) {
        fs.rmSync(dir, { force: true });
        pruned.push(shortPath(dir, home));
      }
      continue;
    }
    if (!st.isDirectory()) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.startsWith(".")) continue;
      if (!aux && keep.has(entry)) continue;
      const full = path.join(dir, entry);
      fs.rmSync(full, { recursive: true, force: true });
      pruned.push(shortPath(full, home));
    }
    if (aux) {
      try {
        if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
      } catch {
        /* non-empty (e.g. dotfiles) or already removed */
      }
    }
  }
  return pruned;
}

export function discoverSkills(dir = skillsDir) {
  const skills = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, entry, "SKILL.md");
    if (!fs.existsSync(file)) continue;
    const { meta } = parseFrontmatter(fs.readFileSync(file, "utf8"));
    skills.push({
      name: entry,
      dir: path.join(dir, entry),
      description: String(meta.description ?? ""),
    });
  }
  return skills;
}

function projectRoot() {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return process.cwd();
  }
}

function truncate(text, max) {
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

function shortPath(target, home = os.homedir()) {
  return target.startsWith(home) ? "~" + target.slice(home.length) : target;
}

// -> "linked" | "unchanged" | "blocked"
export function installLink(srcDir, dest, { force = false } = {}) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let existing = null;
  try {
    existing = fs.lstatSync(dest);
  } catch {
    /* absent */
  }
  if (existing) {
    if (!existing.isSymbolicLink()) {
      if (!force) return "blocked";
      fs.rmSync(dest, { recursive: true, force: true });
    } else {
      if (fs.readlinkSync(dest) === srcDir) return "unchanged";
      fs.rmSync(dest);
    }
  }
  fs.symlinkSync(srcDir, dest);
  return "linked";
}

// -> "copied" | "replaced"
export function installCopy(srcDir, dest) {
  const existed = fs.existsSync(dest);
  if (existed) fs.rmSync(dest, { recursive: true });
  fs.cpSync(srcDir, dest, {
    recursive: true,
    filter: (src) => !COPY_EXCLUDE.test(src),
  });
  return existed ? "replaced" : "copied";
}

export function secondaryTargets(scopeKind, { home = os.homedir(), proot = process.cwd() } = {}) {
  if (scopeKind === "link") {
    return [
      { label: ".claude", dir: path.join(home, ".claude", "skills") },
      { label: ".codex", dir: path.join(home, ".codex", "skills") },
      { label: "antigravity", dir: path.join(home, ".gemini", "config", "skills") },
    ];
  }
  return [{ label: ".claude", dir: path.join(proot, ".claude", "skills") }];
}

export function installSkill(skill, scope, opts = {}) {
  const dest = path.join(scope.dir, skill.name);
  const force = Boolean(opts.force);
  const status =
    scope.kind === "link" ? installLink(skill.dir, dest, { force }) : installCopy(skill.dir, dest);
  if (status === "blocked") {
    return {
      status,
      linked: [],
      blocked: [path.join(shortPath(scope.dir, opts.home), skill.name)],
    };
  }
  const linked = [];
  const blocked = [];
  for (const target of secondaryTargets(scope.kind, opts)) {
    const rel = path.relative(target.dir, dest);
    const linkStatus = installLink(rel, path.join(target.dir, skill.name), { force });
    if (linkStatus === "blocked") {
      blocked.push(path.join(shortPath(target.dir, opts.home), skill.name));
    } else {
      linked.push(target.label);
    }
  }
  return { status, linked, blocked };
}

function bail(message) {
  p.cancel(message);
  process.exit(1);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`equip - install skills from ${shortPath(repoRoot)}

Usage: equip [--all --global]

Interactive: pick skills, then a scope.
  --all --global   Non-interactive: link every skill in this repo across ~/.agents, ~/.claude, ~/.codex, and ~/.gemini/config/skills
  Global           ~/.agents/skills   symlinks to this repo; ~/.claude, ~/.codex, and ~/.gemini/config/skills link through
  Project          <repo>/.agents/skills   copies files; .claude/skills symlinks to them`);
    process.exit(0);
  }
  if (args.includes("--all") && args.includes("--global")) {
    const prune = args.includes("--prune");
    const out = installAllGlobal({ prune });
    const results = prune ? out.results : out;
    const pruned = prune ? out.pruned : [];
    const installed = results.filter((r) => r.status !== "blocked");
    const blocked = results.flatMap((r) => r.blocked);
    console.log(
      `equipped ${installed.length}/${results.length} skills globally (${blocked.length} blocked${prune ? `, ${pruned.length} pruned` : ""})`,
    );
    for (const dest of blocked) {
      console.warn(`blocked (not a symlink): ${dest}`);
    }
    return;
  }
  if (!process.stdin.isTTY) {
    console.error("equip: needs an interactive terminal (or pass --all --global)");
    process.exit(1);
  }

  p.intro("equip");
  p.log.info(`Source: ${shortPath(repoRoot)}`);

  const skills = discoverSkills();
  if (skills.length === 0) bail(`no skills found in ${skillsDir}`);
  p.log.success(`Found ${skills.length} skills`);

  const chosen = await p.multiselect({
    message: "Select skills to install (space to toggle)",
    options: skills.map((s) => ({
      value: s,
      label: s.name,
      hint: truncate(s.description, 64),
    })),
    required: true,
  });
  if (p.isCancel(chosen)) bail("nothing installed");

  const proot = projectRoot();
  const scope = await p.select({
    message: "Install scope",
    options: [
      {
        value: { kind: "link", dir: path.join(os.homedir(), ".agents", "skills") },
        label: "Global · ~/.agents/skills",
        hint: "symlinks to this repo; ~/.claude, ~/.codex, and ~/.gemini/config/skills link through",
      },
      {
        value: { kind: "copy", dir: path.join(proot, ".agents", "skills") },
        label: `Project · ${shortPath(proot)}/.agents/skills`,
        hint: "copies files; .claude/skills symlinks to them",
      },
    ],
  });
  if (p.isCancel(scope)) bail("nothing installed");

  if (scope.kind === "copy" && proot === repoRoot) {
    bail("this is the skills repository itself; a project install here is a no-op");
  }

  if (scope.kind === "copy") {
    const conflicts = chosen.filter((s) => fs.existsSync(path.join(scope.dir, s.name)));
    if (conflicts.length > 0) {
      const ok = await p.confirm({
        message: `Replace ${conflicts.length} already-installed: ${conflicts.map((s) => s.name).join(", ")}?`,
      });
      if (p.isCancel(ok) || !ok) bail("nothing installed");
    }
  }

  // Both scopes share the npx-skills paradigm: the skill lives in .agents/skills
  // (a symlink to this repo globally, a copy in a project), and secondary
  // harness skill directories hold relative symlinks through it.
  const done = [];
  const blocked = [];
  for (const skill of chosen) {
    const result = installSkill(skill, scope, { proot });
    blocked.push(...result.blocked);
    if (result.status === "blocked") continue;
    const suffix = result.linked.length > 0 ? `, ${result.linked.join(", ")} linked` : "";
    done.push(`${skill.name} ${result.status}${suffix}`);
  }

  if (done.length > 0) p.log.success(done.join("\n"));
  for (const dest of blocked) {
    p.log.warn(`${dest} exists and is not a symlink - move it aside first`);
  }

  if (done.length === 0) bail("nothing installed");
  p.outro(
    `${done.length} skill${done.length === 1 ? "" : "s"} → ${shortPath(scope.dir)} · restart open agent sessions to pick them up`,
  );
}

const isMain =
  process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;

if (isMain) {
  await main();
}
