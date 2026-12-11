#!/usr/bin/env bash
# Deploys this repo's global agent config: canonical rules, provider-agnostic
# global instructions, capability manifest, hooks, and skills. Safe to re-run;
# everything is idempotent.
#
# Run it by path from a clone of this repo:   ./install.sh
# A bare `install.sh` makes the shell search PATH, and that search never finds this file.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

for tool in node npm; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "install.sh: $tool is not on PATH. Install Node.js, then run ./install.sh again." >&2
    exit 1
  fi
done

# Destinations that hold a real file or directory. The script never replaces those.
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

# Canonical rules: omp (and anything reading ~/.agents/rules) picks these up natively.
link "$REPO/rules" "$HOME/.agents/rules"

# Canonical rubrics: the judge runner reads these. See docs/rubric-evals.md.
link "$REPO/rubrics" "$HOME/.agents/rubrics"

# Build live box capability manifest (~/.config/agent-capabilities/manifest.md)
# and assemble self-contained global instructions (~/.agents/AGENTS.md).
node "$REPO/bin/refresh-capabilities.mjs"
node "$REPO/bin/build-global-instructions.mjs"

GLOBAL_AGENTS="$HOME/.agents/AGENTS.md"

# Prose tier across all harnesses: Claude Code, Codex CLI, Gemini CLI, Antigravity.
link "$GLOBAL_AGENTS" "$HOME/.claude/CLAUDE.md" \
  "To keep your own file: move machine-local notes to ~/.config/agent-capabilities/box.md and re-run ./install.sh."
link "$GLOBAL_AGENTS" "$HOME/.codex/AGENTS.md"
link "$GLOBAL_AGENTS" "$HOME/.gemini/config/GEMINI.md"
link "$GLOBAL_AGENTS" "$HOME/.gemini/GEMINI.md"

if [ -d "$HOME/.t3/userdata/providers/antigravity" ]; then
  for cfg_dir in "$HOME/.t3/userdata/providers/antigravity"/*/config; do
    if [ -d "$cfg_dir" ]; then
      link "$GLOBAL_AGENTS" "$cfg_dir/GEMINI.md"
    fi
  done
fi

# Keep legacy prompt path synced for any tool/skill referencing ~/.claude/prompts/multi-agent-orchestrator.md.
link "$REPO/home/multi-agent-orchestrator.md" "$HOME/.claude/prompts/multi-agent-orchestrator.md"

# Enforcement + SessionStart tier for Claude Code, Codex CLI, and Antigravity.
node "$REPO/hooks/install.mjs"

# Skill installer: the `equip` command, runnable from any directory. The
# package's prepare script links the bin, so plain `npm install` wires it too.
(cd "$REPO" && npm install --no-fund --no-audit --silent)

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
echo "done - restart open agent sessions to pick up hooks (Codex: run /hooks once to trust them)"
