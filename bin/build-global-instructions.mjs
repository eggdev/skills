#!/usr/bin/env node
// Assembles global provider-agnostic agent instructions into ~/.agents/AGENTS.md:
//   home/AGENTS.md + home/multi-agent-orchestrator.md
//   + optional ~/.config/agent-capabilities/box.md
//   + pointer to ~/.config/agent-capabilities/manifest.md

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const home = os.homedir();
const agentsDir = process.env.AGENTS_HOME_DIR || path.join(home, ".agents");
const capDir = process.env.AGENT_CAPABILITIES_DIR || path.join(home, ".config", "agent-capabilities");
const outPath = path.join(agentsDir, "AGENTS.md");
const MAX_BYTES = 20_000;

export function assembleGlobalInstructions({
  skillsRepoRoot = repoRoot,
  capabilitiesDir = capDir,
} = {}) {
  const parts = [
    fs.readFileSync(path.join(skillsRepoRoot, "home", "AGENTS.md"), "utf8").trim(),
    fs.readFileSync(path.join(skillsRepoRoot, "home", "multi-agent-orchestrator.md"), "utf8").trim(),
  ];

  const boxPath = path.join(capabilitiesDir, "box.md");
  if (fs.existsSync(boxPath)) {
    const boxText = fs.readFileSync(boxPath, "utf8").trim();
    if (boxText) parts.push(boxText);
  }

  parts.push(
    [
      "## Live box capabilities",
      "",
      "Live machine inventory (SSH hosts, linked T3 environments, 1Password vault/item names, SimLock hosts, CLI tools, and active services) is written to `~/.config/agent-capabilities/manifest.md`. Read it before claiming a tool, secret, peer, or simulator is unavailable.",
    ].join("\n"),
  );

  const combined = parts.join("\n\n---\n\n") + "\n";
  const byteLen = Buffer.byteLength(combined, "utf8");
  if (byteLen >= MAX_BYTES) {
    throw new Error(
      `Assembled global instructions (${byteLen} bytes) exceed safety cap (${MAX_BYTES} bytes)`,
    );
  }
  return combined;
}

function main() {
  const combined = assembleGlobalInstructions();
  fs.mkdirSync(agentsDir, { recursive: true });
  const tmpPath = `${outPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, combined, { mode: 0o600 });
  fs.chmodSync(tmpPath, 0o600);
  fs.renameSync(tmpPath, outPath);
  console.log(`wrote ${outPath} (${Buffer.byteLength(combined, "utf8")} bytes)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
