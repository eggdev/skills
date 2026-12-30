#!/usr/bin/env node
// Assembles concise global provider-agnostic agent instructions (~4.5 KB) into ~/.agents/AGENTS.md:
//   home/AGENTS.md + home/multi-agent-orchestrator.md
//   (Machine-local inventory lives in ~/.config/agent-capabilities/manifest.md and optional box.md,
//    referenced on demand rather than duplicated verbatim in Turn-0 instructions.)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const home = os.homedir();
const agentsDir = process.env.AGENTS_HOME_DIR || path.join(home, ".agents");
const outPath = path.join(agentsDir, "AGENTS.md");
const MAX_BYTES = 6_500;

export function assembleGlobalInstructions({ skillsRepoRoot = repoRoot } = {}) {
  const parts = [
    fs.readFileSync(path.join(skillsRepoRoot, "home", "AGENTS.md"), "utf8").trim(),
    fs.readFileSync(path.join(skillsRepoRoot, "home", "multi-agent-orchestrator.md"), "utf8").trim(),
  ];

  const combined = parts.join("\n\n---\n\n") + "\n";
  const byteLen = Buffer.byteLength(combined, "utf8");
  if (byteLen >= MAX_BYTES) {
    throw new Error(
      `Assembled global instructions (${byteLen} bytes) exceed Turn-0 budget cap (${MAX_BYTES} bytes)`,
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

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))
) {
  main();
}
