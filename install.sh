#!/usr/bin/env bash
# Deploys this repo's global agent config across Antigravity, Codex, Pi (`qwen`),
# and Claude Code: canonical rules, worker.md contract, concise global instructions,
# capability manifest, hooks (with automatic Codex trusted_hash sync), and curated
# global skills. Safe to re-run; everything is idempotent.
#
# Run it by path from a clone of this repo:   ./install.sh
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

for tool in node npm; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "install.sh: $tool is not on PATH. Install Node.js, then run ./install.sh again." >&2
    exit 1
  fi
done

kept=""

link() {
  local target="$1" dest="$2" alternative="${3:-}"
  if [ -e "$dest" ] && [ ! -L "$dest" ]; then
    kept+="  $dest"$'\n'
    kept+="    To use this repo's version: move it aside, then run ./install.sh again."$'\n'
    if [ -n "$alternative" ]; then kept+="    $alternative"$'\n'; fi
    return
  fi
  mkdir -p "$(dirname "$dest")"
  ln -sfn "$target" "$dest"
  echo "linked $dest -> $target"
}

# Remove retired rubrics symlink if present.
if [ -L "$HOME/.agents/rubrics" ]; then
  rm -f "$HOME/.agents/rubrics"
fi

# Canonical rules and transitive worker contract.
link "$REPO/rules" "$HOME/.agents/rules"
link "$REPO/home/worker.md" "$HOME/.agents/worker.md"

# Build live box capability manifest (~/.config/agent-capabilities/manifest.md)
# and assemble concise global instructions (~/.agents/AGENTS.md).
node "$REPO/bin/refresh-capabilities.mjs"
node "$REPO/bin/build-global-instructions.mjs"

GLOBAL_AGENTS="$HOME/.agents/AGENTS.md"

# Prose tier across all harnesses: Codex CLI, Antigravity/Gemini CLI, Pi (`qwen`), Claude Code.
link "$GLOBAL_AGENTS" "$HOME/.codex/AGENTS.md"
link "$GLOBAL_AGENTS" "$HOME/.gemini/config/GEMINI.md"
link "$GLOBAL_AGENTS" "$HOME/.gemini/GEMINI.md"
link "$GLOBAL_AGENTS" "$HOME/.claude/CLAUDE.md" \
  "To keep your own file: move machine-local notes to ~/.config/agent-capabilities/box.md and re-run ./install.sh."

if [ -d "$HOME/.t3/userdata/providers/antigravity" ]; then
  for profile_dir in "$HOME/.t3/userdata/providers/antigravity"/*; do
    if [ -d "$profile_dir" ]; then
      link "$HOME/.gemini/GEMINI.md" "$profile_dir/GEMINI.md"
    fi
    if [ -d "$profile_dir/config" ]; then
      link "$GLOBAL_AGENTS" "$profile_dir/config/GEMINI.md"
    fi
  done
fi

link "$REPO/home/multi-agent-orchestrator.md" "$HOME/.claude/prompts/multi-agent-orchestrator.md"

# Install npm dependencies + link global `equip` CLI, then sync global skills & Pi (`~/.pi/agent/`).
(cd "$REPO" && npm install --no-fund --no-audit --silent)
node "$REPO/bin/equip.mjs" --all --global --prune
node "$REPO/bin/sync-pi.mjs"

# Enforcement + SessionStart tier across Antigravity, Codex (with trusted_hash sync), and Claude Code.
node "$REPO/hooks/install.mjs"

if ! node --test "$REPO/hooks/rule-gate.test.mjs" "$REPO/bin/equip.test.mjs"; then
  echo "install.sh: tests failed. Run 'npm test' in $REPO to see the failures." >&2
  exit 1
fi
echo "rule-gate and equip tests pass"

if [ -n "$kept" ]; then
  {
    echo
    echo "Not linked, because a real file or directory is already there:"
    printf '%s' "$kept"
  } >&2
fi
echo "done - global instructions, worker.md, skills, Pi settings, and hooks (including Codex trusted_hash) synced"
