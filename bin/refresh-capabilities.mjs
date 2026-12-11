#!/usr/bin/env node
// Generates ~/.config/agent-capabilities/manifest.md (chmod 0600) from live
// machine ground truth. Zero external dependencies; fail-safe; NEVER prints
// secret values, tokens, or credentials.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const home = os.homedir();
const capDir = process.env.AGENT_CAPABILITIES_DIR || path.join(home, ".config", "agent-capabilities");
const outPath = path.join(capDir, "manifest.md");

const extraPathDirs = [
  path.join(home, ".local", "bin"),
  path.join(home, ".local", "share", "mise", "shims"),
  "/opt/homebrew/bin",
  "/usr/local/bin",
  "/Applications/Tailscale.app/Contents/MacOS",
];

const execEnv = {
  ...process.env,
  PATH: [...extraPathDirs, process.env.PATH || ""].filter(Boolean).join(path.delimiter),
};

function runCmd(cmd, args, timeout = 4000) {
  try {
    return execFileSync(cmd, args, {
      env: execEnv,
      encoding: "utf8",
      timeout,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function findBin(names) {
  const dirs = (execEnv.PATH || "").split(path.delimiter).filter(Boolean);
  for (const name of names) {
    for (const dir of dirs) {
      const candidate = path.join(dir, name);
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        const st = fs.statSync(candidate);
        if (st.isFile()) return candidate;
      } catch {
        /* continue */
      }
    }
  }
  return null;
}

function getTailscale() {
  const bin = findBin(["tailscale", "Tailscale"]);
  if (!bin) return null;
  const raw = runCmd(bin, ["status", "--json"], 3000);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const dns = String(data?.Self?.DNSName || "").replace(/\.$/, "");
    const ips = Array.isArray(data?.Self?.TailscaleIPs) ? data.Self.TailscaleIPs : [];
    const ip = ips.find((x) => String(x).includes(".")) || ips[0] || "";
    return dns || ip ? `${dns}${ip ? ` (${ip})` : ""}` : null;
  } catch {
    return null;
  }
}

function getSshHosts() {
  const cfgPath = path.join(home, ".ssh", "config");
  if (!fs.existsSync(cfgPath)) return [];
  const lines = fs.readFileSync(cfgPath, "utf8").split(/\r?\n/);
  const hosts = [];
  let current = null;
  for (const line of lines) {
    const stripped = line.replace(/#.*$/, "").trim();
    if (!stripped) continue;
    const hostMatch = stripped.match(/^Host\s+(.+)$/i);
    if (hostMatch) {
      const aliases = hostMatch[1]
        .split(/\s+/)
        .map((a) => a.trim())
        .filter((a) => a && !a.includes("*") && !a.includes("?"));
      current = aliases.length > 0 ? { aliases, hostName: "" } : null;
      if (current) hosts.push(current);
      continue;
    }
    const hnMatch = stripped.match(/^HostName\s+(\S+)$/i);
    if (hnMatch && current) {
      current.hostName = hnMatch[1];
    }
  }
  return [...new Set(
    hosts.map((h) => {
      const first = h.aliases[0];
      const names = h.aliases.join(" / ");
      return h.hostName && h.hostName !== first ? `${names} -> ${h.hostName}` : names;
    }),
  )];
}

function getT3Peers() {
  const dbPath = path.join(home, ".t3", "userdata", "statev2.sqlite");
  if (!fs.existsSync(dbPath)) return [];
  const sql =
    "SELECT environment_id || '|' || COALESCE(label,'') || '|' || COALESCE(access,'') || '|' || COALESCE(last_reached_at,'') FROM peer_environment_links;";
  const raw = runCmd("sqlite3", ["-readonly", dbPath, sql], 3000);
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [id, label, access, reached] = line.split("|");
      return `${label || id} (id: \`${id}\`, access: ${access}${reached ? `, last: ${reached.slice(0, 16)}` : ""})`;
    });
}

function getSimlockHosts() {
  const settingsPath = path.join(home, ".t3", "userdata", "settings.json");
  if (!fs.existsSync(settingsPath)) return [];
  try {
    const s = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    const hosts = Array.isArray(s.simlockDeviceHosts) ? s.simlockDeviceHosts : [];
    return hosts
      .filter((h) => h && (h.label || h.gatewayUrl))
      .map((h) => `${h.label || h.id} (${h.gatewayUrl || "local"})`);
  } catch {
    return [];
  }
}

function getAvailableTools() {
  const wanted = [
    "op",
    "op-sa",
    "op-env-run",
    "bs-op",
    "bs-env-run",
    "gh",
    "eas",
    "wrangler",
    "bun",
    "mise",
    "restic",
    "agy",
    "claude",
    "codex",
    "t3",
    "simlock",
    "agent-device",
    "x-api",
    "pi",
  ];
  return wanted.filter((name) => Boolean(findBin([name])));
}

function getOpInventory() {
  const opSa = findBin(["op-sa"]);
  if (!opSa) return null;
  const raw = runCmd(opSa, ["item", "list", "--format=json"], 8000);
  if (!raw) return null;
  try {
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) return null;
    const byVault = new Map();
    for (const item of items) {
      const vault = item?.vault?.name || "default";
      const title = item?.title;
      if (!title) continue;
      if (!byVault.has(vault)) byVault.set(vault, []);
      byVault.get(vault).push(String(title));
    }
    return [...byVault.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([vault, titles]) => `- \`${vault}\`: ${titles.sort().join(", ")}`);
  } catch {
    return null;
  }
}

function getServices() {
  if (process.platform === "linux") {
    const units = [
      "t3code.service",
      "local-ci.service",
      "sprig.service",
      "factory-node.service",
      "agent-archive.timer",
      "clutch-brief.timer",
    ];
    const active = [];
    for (const u of units) {
      const state = runCmd("systemctl", ["--user", "is-active", u], 2000);
      if (state === "active") active.push(u);
    }
    return active;
  }
  if (process.platform === "darwin") {
    const raw = runCmd("launchctl", ["list"], 3000);
    if (!raw) return [];
    const matches = [];
    for (const line of raw.split(/\r?\n/)) {
      const cols = line.trim().split(/\s+/);
      const label = cols.at(-1) || "";
      if (/agent-archive|simlock|t3tools|t3code/i.test(label)) {
        matches.push(label);
      }
    }
    return [...new Set(matches)].sort();
  }
  return [];
}

function buildManifest() {
  const now = new Date().toISOString();
  const host = os.hostname();
  const ts = getTailscale();
  const sshHosts = getSshHosts();
  const t3Peers = getT3Peers();
  const simlockHosts = getSimlockHosts();
  const tools = getAvailableTools();
  const opInventory = getOpInventory();
  const services = getServices();
  const boxMdExists = fs.existsSync(path.join(capDir, "box.md"));

  const lines = [
    "# Agent Capability Manifest",
    "",
    `Generated: ${now} · Host: \`${host}\` (${process.platform}/${process.arch})${ts ? ` · Tailnet: \`${ts}\`` : ""}`,
    "",
    "## Peers & Remote Access",
    `- **SSH hosts**: ${sshHosts.length > 0 ? sshHosts.join("; ") : "none configured in ~/.ssh/config"}`,
    `- **T3 linked environments**: ${t3Peers.length > 0 ? t3Peers.join("; ") : "none"}`,
    `- **SimLock device hosts**: ${simlockHosts.length > 0 ? simlockHosts.join("; ") : "none configured in T3 settings (check local simulators if macOS)"}`,
    "",
    "## Available CLI & Ops Tools",
    tools.length > 0 ? `- ${tools.map((t) => `\`${t}\``).join(", ")}` : "- none detected",
    "",
    "## 1Password Inventory (names only — never echo values)",
  ];

  if (opInventory && opInventory.length > 0) {
    lines.push(...opInventory);
  } else {
    lines.push(
      findBin(["op"])
        ? "- `op` CLI present (no `op-sa` service-account inventory on this host)"
        : "- not available on this host",
    );
  }

  lines.push(
    "",
    "## Active Background Services",
    services.length > 0 ? `- ${services.map((s) => `\`${s}\``).join(", ")}` : "- none detected",
    "",
    "## Shared Customizations",
    "- **Skills**: `~/.agents/skills` (linked across Claude, Codex, Antigravity)",
    "- **Rules**: `~/.agents/rules`",
    `- **Box secrets notes**: ${boxMdExists ? "`~/.config/agent-capabilities/box.md`" : "not present on this host"}`,
    "",
  );

  return lines.join("\n");
}

function main() {
  fs.mkdirSync(capDir, { recursive: true, mode: 0o700 });
  const content = buildManifest();
  const tmpPath = `${outPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, content, { mode: 0o600 });
  fs.chmodSync(tmpPath, 0o600);
  fs.renameSync(tmpPath, outPath);
  if (process.argv.includes("--print")) {
    process.stdout.write(content);
  } else {
    console.log(`wrote ${outPath} (${Buffer.byteLength(content, "utf8")} bytes)`);
  }
}

main();
