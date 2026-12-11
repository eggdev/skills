#!/usr/bin/env node
// session-start: injects ~/.config/agent-capabilities/manifest.md (and box.md if
// present) at session start for both Antigravity and Claude Code. Fail-open.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const MAX_INJECT_BYTES = 4096;

function truncateBytes(text, maxBytes) {
  const buf = Buffer.from(text, "utf8");
  if (buf.length <= maxBytes) return text;
  return buf.subarray(0, maxBytes - 32).toString("utf8").replace(/\uFFFD+$/, "") + "\n\n[truncated]";
}

export function runSessionStart(input, opts = {}) {
  const home = opts.home || os.homedir();
  const capDir =
    opts.capDir ||
    process.env.AGENT_CAPABILITIES_DIR ||
    path.join(home, ".config", "agent-capabilities");
  const manifestPath = path.join(capDir, "manifest.md");
  const boxPath = path.join(capDir, "box.md");
  const refreshScript =
    opts.refreshScript ||
    path.join(
      path.dirname(path.dirname(fileURLToPath(import.meta.url))),
      "bin",
      "refresh-capabilities.mjs",
    );

  let needsRefresh = true;
  try {
    const st = fs.statSync(manifestPath);
    if (Date.now() - st.mtimeMs < SIX_HOURS_MS) {
      needsRefresh = false;
    }
  } catch {
    needsRefresh = true;
  }

  if (needsRefresh && !opts.skipRefresh && fs.existsSync(refreshScript)) {
    try {
      execFileSync(process.execPath, [refreshScript], {
        env: { ...process.env, AGENT_CAPABILITIES_DIR: capDir },
        timeout: 4000,
        stdio: "ignore",
      });
    } catch {
      /* fail open */
    }
  }

  const parts = [];
  for (const p of [manifestPath, boxPath]) {
    try {
      const txt = fs.readFileSync(p, "utf8").trim();
      if (txt) parts.push(txt);
    } catch {
      /* optional */
    }
  }
  const combined = truncateBytes(parts.join("\n\n"), MAX_INJECT_BYTES).trim();

  const isAntigravity = typeof input?.hookEventName === "string";
  if (isAntigravity) {
    if (input.hookEventName !== "SessionStart" || !combined) return {};
    return {
      injectSteps: [
        {
          systemMessage: {
            systemMessage: combined,
          },
        },
      ],
    };
  }

  if (input?.hook_event_name === "SessionStart") {
    if (!combined) return null;
    return {
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: combined,
      },
    };
  }

  return null;
}

function main() {
  let input = {};
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    if (raw) input = JSON.parse(raw);
  } catch {
    return;
  }
  const out = runSessionStart(input);
  if (out !== null) {
    process.stdout.write(JSON.stringify(out));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch {
    /* fail open */
  }
}
