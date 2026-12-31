#!/usr/bin/env node
// Wires rule-gate and session-start capability injection into:
//   ~/.claude/settings.json  (Claude Code)
//   ~/.codex/hooks.json      (Codex CLI) + ~/.codex/config.toml trusted_hash
//   ~/.gemini/config/hooks.json (+ ~/.t3/userdata/providers/antigravity/*/config/hooks.json)
//   ~/.pi/agent/extensions/rule-gate.js (Pi / Spark Local extension)
// Idempotent: existing entries for these scripts are replaced; everything else is preserved.

import crypto from "node:crypto";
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

function camelToSnakeEvent(eventName) {
  return String(eventName)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .toLowerCase();
}

function sortKeysDeep(val) {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === "object") {
    const out = {};
    for (const k of Object.keys(val).sort()) {
      if (val[k] !== undefined) out[k] = sortKeysDeep(val[k]);
    }
    return out;
  }
  return val;
}

// Reproduces codex-rs/hooks/src/engine/discovery.rs `hook_hash` + `version_for_toml`
// (`NormalizedHookIdentity` serialized with sorted keys and SHA-256 prefixed with `sha256:`).
export function computeCodexHookTrustedHash(eventName, matcher, handler) {
  const normalizedHandler = {
    async: Boolean(handler.async ?? false),
    command: String(handler.command),
    type: String(handler.type ?? "command"),
  };
  const cmdWin = handler.commandWindows ?? handler.command_windows;
  if (cmdWin != null) normalizedHandler.commandWindows = String(cmdWin);
  if (handler.timeout != null) normalizedHandler.timeout = Number(handler.timeout);
  if (handler.statusMessage != null) normalizedHandler.statusMessage = String(handler.statusMessage);
  if (handler.additionalContextLimit != null) {
    normalizedHandler.additionalContextLimit = Number(handler.additionalContextLimit);
  }
  if (handler.onFailure != null) normalizedHandler.onFailure = String(handler.onFailure);

  const identity = {
    event_name: camelToSnakeEvent(eventName),
    hooks: [normalizedHandler],
  };
  if (matcher !== undefined && matcher !== null) {
    identity.matcher = String(matcher);
  }
  const canonical = JSON.stringify(sortKeysDeep(identity));
  const hex = crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
  return `sha256:${hex}`;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Updates or inserts `[hooks.state."<codexHooksFile>:<event>:<gi>:<hi>"]` trusted_hash entries
// in `~/.codex/config.toml` while leaving all other TOML sections and repo hook states untouched.
export function syncCodexConfigTrustedHashes(configTomlText, codexHooksFile, hooksObj) {
  const resolvedHooksFile = path.resolve(codexHooksFile);
  const desired = new Map();
  for (const [eventName, groups] of Object.entries(hooksObj ?? {})) {
    if (!Array.isArray(groups)) continue;
    const evSnake = camelToSnakeEvent(eventName);
    groups.forEach((group, gi) => {
      const matcher = group?.matcher ?? null;
      (group?.hooks ?? []).forEach((handler, hi) => {
        if (!handler || (handler.type ?? "command") !== "command" || !handler.command) return;
        const key = `${resolvedHooksFile}:${evSnake}:${gi}:${hi}`;
        desired.set(key, computeCodexHookTrustedHash(eventName, matcher, handler));
      });
    });
  }

  let out = String(configTomlText ?? "");
  const updatedKeys = new Set();

  // Replace existing matching [hooks.state."<resolvedHooksFile>:..."] blocks in place,
  // or drop stale ones for this exact hooks.json file if their index no longer exists.
  const blockRe = new RegExp(
    `(^\\[hooks\\.state\\."(${escapeRegExp(resolvedHooksFile)}:[^"]+)"\\]\\r?\\n)([\\s\\S]*?)(?=^\\[|\\z)`,
    "gm",
  );
  // JS RegExp lacks \z; split by top-level table headers instead for 100% deterministic editing.
  const lines = out.split(/\r?\n/);
  const keptLines = [];
  let i = 0;
  while (i < lines.length) {
    const headerMatch = lines[i].match(/^\[hooks\.state\."([^"]+)"\]\s*$/);
    if (headerMatch && headerMatch[1].startsWith(`${resolvedHooksFile}:`)) {
      const stateKey = headerMatch[1];
      let end = i + 1;
      while (end < lines.length && !lines[end].startsWith("[")) end++;
      if (desired.has(stateKey)) {
        const hash = desired.get(stateKey);
        updatedKeys.add(stateKey);
        keptLines.push(lines[i]);
        let sawHash = false;
        for (let j = i + 1; j < end; j++) {
          if (/^\s*trusted_hash\s*=/.test(lines[j])) {
            keptLines.push(`trusted_hash = "${hash}"`);
            sawHash = true;
          } else {
            keptLines.push(lines[j]);
          }
        }
        if (!sawHash) {
          // Insert right after header
          keptLines.splice(keptLines.length - (end - i - 1), 0, `trusted_hash = "${hash}"`);
        }
      }
      i = end;
      continue;
    }
    keptLines.push(lines[i]);
    i++;
  }

  for (const [stateKey, hash] of desired.entries()) {
    if (updatedKeys.has(stateKey)) continue;
    if (keptLines.length > 0 && keptLines.at(-1)?.trim() !== "") {
      keptLines.push("");
    }
    keptLines.push(`[hooks.state."${stateKey}"]`);
    keptLines.push(`trusted_hash = "${hash}"`);
    keptLines.push("");
  }

  return keptLines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

export function runInstallHooks({ customHome = home } = {}) {
  const claudeFile = path.join(customHome, ".claude", "settings.json");
  const codexFile = path.join(customHome, ".codex", "hooks.json");
  const codexConfigFile = path.join(customHome, ".codex", "config.toml");
  const agyFile = path.join(customHome, ".gemini", "config", "hooks.json");

  const claudeData = readJson(claudeFile);
  const codexData = readJson(codexFile);
  const agyData = readJson(agyFile);

  // 1. Claude Code
  claudeData.hooks ??= {};
  const claudeMatcher =
    "Edit|MultiEdit|Write|NotebookEdit|Bash|mcp__t3-code__tool_call|mcp__t3-code__t3_project_create|mcp__t3-code__t3_project_clone";
  upsertClaudeCodex(claudeData.hooks, "PreToolUse", claudeMatcher, "rule-gate.mjs", ruleGateCmd);
  upsertClaudeCodex(claudeData.hooks, "PostToolUse", claudeMatcher, "rule-gate.mjs", ruleGateCmd);
  upsertClaudeCodex(claudeData.hooks, "SessionStart", null, "session-start.mjs", sessionStartCmd);
  fs.mkdirSync(path.dirname(claudeFile), { recursive: true });
  fs.writeFileSync(claudeFile, JSON.stringify(claudeData, null, 2) + "\n");
  console.log(`wired rule-gate + session-start hooks into ${claudeFile}`);

  // 2. Codex CLI + automatic config.toml trusted_hash sync
  codexData.hooks ??= {};
  upsertClaudeCodex(codexData.hooks, "PreToolUse", ".*", "rule-gate.mjs", ruleGateCmd);
  upsertClaudeCodex(codexData.hooks, "PostToolUse", ".*", "rule-gate.mjs", ruleGateCmd);
  upsertClaudeCodex(codexData.hooks, "SessionStart", null, "session-start.mjs", sessionStartCmd);
  fs.mkdirSync(path.dirname(codexFile), { recursive: true });
  fs.writeFileSync(codexFile, JSON.stringify(codexData, null, 2) + "\n");

  let existingToml = "";
  try {
    existingToml = fs.readFileSync(codexConfigFile, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
  const updatedToml = syncCodexConfigTrustedHashes(existingToml, codexFile, codexData.hooks);
  fs.writeFileSync(codexConfigFile, updatedToml);
  console.log(`wired rule-gate + session-start hooks into ${codexFile} and synced trusted_hash in ${codexConfigFile}`);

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
    PreInvocation: [
      {
        type: "command",
        command: ruleGateCmd,
        timeout: 10,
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

  const t3AgyRoot = path.join(customHome, ".t3", "userdata", "providers", "antigravity");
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

  // 4. Pi (~/.pi/agent/extensions/rule-gate.js -> managed ESM re-export of hooks/pi-rule-gate.mjs)
  const piExtSrc = path.join(repoRoot, "hooks", "pi-rule-gate.mjs");
  if (fs.existsSync(piExtSrc)) {
    const piExtDir = path.join(customHome, ".pi", "agent", "extensions");
    const piExtDest = path.join(piExtDir, "rule-gate.js");
    const marker = "// Managed by eggdev/skills hooks/install.mjs";
    const shim = `${marker}\nexport { default } from ${JSON.stringify(piExtSrc)};\n`;
    fs.mkdirSync(piExtDir, { recursive: true });
    let existing = null;
    try {
      const st = fs.lstatSync(piExtDest);
      if (st.isSymbolicLink()) {
        fs.rmSync(piExtDest);
      } else {
        existing = fs.readFileSync(piExtDest, "utf8");
      }
    } catch {
      /* absent */
    }
    if (existing !== null && !existing.startsWith(marker)) {
      console.warn(`skipped ${piExtDest}: exists and is not managed by hooks/install.mjs`);
    } else if (existing !== shim) {
      fs.writeFileSync(piExtDest, shim);
      console.log(`wired Pi rule-gate extension into ${piExtDest} -> ${piExtSrc}`);
    }
  }
}

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))
) {
  runInstallHooks();
}
