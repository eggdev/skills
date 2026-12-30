#!/usr/bin/env node
// Wires rule-gate and session-start capability injection into:
//   ~/.claude/settings.json  (Claude Code)
//   ~/.codex/hooks.json      (Codex CLI)
//   ~/.gemini/config/hooks.json (+ ~/.t3/userdata/providers/antigravity/*/config/hooks.json)
// Idempotent: existing entries for these scripts are replaced; everything else is preserved.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const nodeCmd =
  'PATH="$HOME/.local/share/mise/shims:/opt/homebrew/bin:/usr/local/bin:$PATH" node';
const ruleGateCmd = `${nodeCmd} "${path.join(repoRoot, "hooks", "rule-gate.mjs")}"`;
const sessionStartCmd = `${nodeCmd} "${path.join(repoRoot, "hooks", "session-start.mjs")}"`;
const home = os.homedir();

function upsertClaudeCodex(hooks, event, matcher, scriptName, cmd) {
  const groups = (hooks[event] ?? []).map((group) => ({
    ...group,
    hooks: (group.hooks ?? []).filter((h) => !String(h.command).includes(scriptName)),
  }));
  hooks[event] = groups.filter((g) => g.hooks.length > 0);
  const entry = { hooks: [{ type: "command", command: cmd, timeout: 10 }] };
  if (matcher !== undefined && matcher !== null) {
    entry.matcher = matcher;
  }
  hooks[event].push(entry);
}

// An absent or empty file starts fresh. A file that holds invalid JSON stops the
// install, because a rewrite would discard the settings in it.
function readJson(file) {
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (text.trim() === "") return {};
  try {
    return JSON.parse(text);
  } catch (error) {
    console.error(`${file} is not valid JSON: ${error.message}`);
    console.error("Repair the file, then run ./install.sh again. No hook files were changed.");
    process.exit(1);
  }
}

const claudeFile = path.join(home, ".claude", "settings.json");
const codexFile = path.join(home, ".codex", "hooks.json");
const agyFile = path.join(home, ".gemini", "config", "hooks.json");

// Read every file before the first write, so a bad file leaves all of them unchanged.
const claudeData = readJson(claudeFile);
const codexData = readJson(codexFile);
const agyData = readJson(agyFile);

// 1. Claude Code
claudeData.hooks ??= {};
const claudeMatcher = "Edit|MultiEdit|Write|NotebookEdit|Bash|mcp__t3-code__tool_call|mcp__t3-code__t3_project_create|mcp__t3-code__t3_project_clone";
upsertClaudeCodex(claudeData.hooks, "PreToolUse", claudeMatcher, "rule-gate.mjs", ruleGateCmd);
upsertClaudeCodex(claudeData.hooks, "PostToolUse", claudeMatcher, "rule-gate.mjs", ruleGateCmd);
upsertClaudeCodex(claudeData.hooks, "SessionStart", null, "session-start.mjs", sessionStartCmd);
fs.mkdirSync(path.dirname(claudeFile), { recursive: true });
fs.writeFileSync(claudeFile, JSON.stringify(claudeData, null, 2) + "\n");
console.log(`wired rule-gate + session-start hooks into ${claudeFile}`);

// 2. Codex CLI
codexData.hooks ??= {};
upsertClaudeCodex(codexData.hooks, "PreToolUse", ".*", "rule-gate.mjs", ruleGateCmd);
upsertClaudeCodex(codexData.hooks, "PostToolUse", ".*", "rule-gate.mjs", ruleGateCmd);
fs.mkdirSync(path.dirname(codexFile), { recursive: true });
fs.writeFileSync(codexFile, JSON.stringify(codexData, null, 2) + "\n");
console.log(`wired rule-gate hooks into ${codexFile}`);

// 3. Antigravity (~/.gemini/config/hooks.json + symlink into T3 provider configs)
const agyMatcher =
  "run_command|edit_file|write_file|write_to_file|replace_file_content|multi_replace_file_content|mcp_t3-code_tool_call|t3_project_create|t3_project_clone";
agyData["rule-gate"] = {
  PreToolUse: [
    {
      matcher: agyMatcher,
      hooks: [{ type: "command", command: ruleGateCmd, timeout: 10 }],
    },
  ],
  PostToolUse: [
    {
      matcher: agyMatcher,
      hooks: [{ type: "command", command: ruleGateCmd, timeout: 10 }],
    },
  ],
};
agyData["capability-manifest"] = {
  SessionStart: [
    {
      type: "command",
      command: sessionStartCmd,
      timeout: 10,
    },
  ],
};
fs.mkdirSync(path.dirname(agyFile), { recursive: true });
fs.writeFileSync(agyFile, JSON.stringify(agyData, null, 2) + "\n");
console.log(`wired rule-gate + session-start hooks into ${agyFile}`);

const t3AgyRoot = path.join(home, ".t3", "userdata", "providers", "antigravity");
if (fs.existsSync(t3AgyRoot)) {
  for (const entry of fs.readdirSync(t3AgyRoot)) {
    const cfgDir = path.join(t3AgyRoot, entry, "config");
    if (!fs.existsSync(cfgDir)) continue;
    const dest = path.join(cfgDir, "hooks.json");
    let st = null;
    try {
      st = fs.lstatSync(dest);
    } catch {
      /* absent */
    }
    if (st && !st.isSymbolicLink()) {
      console.warn(`skipped ${dest}: exists and is not a symlink`);
      continue;
    }
    if (st) {
      if (fs.readlinkSync(dest) === agyFile) continue;
      fs.rmSync(dest);
    }
    fs.symlinkSync(agyFile, dest);
    console.log(`linked ${dest} -> ${agyFile}`);
  }
}
