#!/usr/bin/env node
// Syncs Pi (`qwen` / Spark Local) harness configuration in ~/.pi/agent/:
//   1. Creates ~/.pi/agent/ cleanly if absent (e.g. on dev-hub).
//   2. Links ~/.pi/agent/AGENTS.md -> ~/.agents/AGENTS.md (replacing stale plain AGENTS.md).
//   3. Updates ~/.pi/agent/settings.json with the curated skill allowlist pointing to
//      $HOME/.agents/skills/<name> while preserving all provider/model/compaction settings.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PI_CURATED_SKILLS = [
  "effect-4",
  "codebase-design",
  "tdd",
  "grilling",
  "emil-design-foundations",
  "emil-component-design",
  "emil-forms-and-inputs",
  "emil-touch-and-accessibility",
  "emil-ui-polish",
  "emil-unslop-code",
  "t3-board",
  "simlock",
];

export function syncPiAgent({ home = os.homedir() } = {}) {
  const piDir = path.join(home, ".pi", "agent");
  const globalAgentsMd = path.join(home, ".agents", "AGENTS.md");
  const piAgentsMd = path.join(piDir, "AGENTS.md");
  const settingsPath = path.join(piDir, "settings.json");

  fs.mkdirSync(piDir, { recursive: true });

  let existing = null;
  try {
    existing = fs.lstatSync(piAgentsMd);
  } catch {
    /* absent */
  }
  if (existing) {
    if (!existing.isSymbolicLink() || fs.readlinkSync(piAgentsMd) !== globalAgentsMd) {
      fs.rmSync(piAgentsMd, { force: true });
      fs.symlinkSync(globalAgentsMd, piAgentsMd);
    }
  } else {
    fs.symlinkSync(globalAgentsMd, piAgentsMd);
  }

  let settings = {};
  if (fs.existsSync(settingsPath)) {
    const raw = fs.readFileSync(settingsPath, "utf8").trim();
    if (raw) settings = JSON.parse(raw);
  } else {
    settings = {
      enableInstallTelemetry: false,
    };
  }

  settings.skills = [
    "!skills/**",
    ...PI_CURATED_SKILLS.map((name) => path.join(home, ".agents", "skills", name)),
  ];

  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n");
  console.log(
    `synced ${piAgentsMd} -> ${globalAgentsMd} and ${PI_CURATED_SKILLS.length} curated skills in ${settingsPath}`,
  );
}

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))
) {
  syncPiAgent();
}
