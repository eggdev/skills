# Skills & Agent Harness Policy (`@eggdev/skills`)

Canonical global instructions, transitive worker contract, mechanical rule-gate hooks, capability manifest generator, and curated 26-skill core across **Antigravity**, **Codex**, and **Pi (`qwen` / Spark Local)**.

## Architecture

| Layer | Source | Deployed To | Turn-0 Cost |
| --- | --- | --- | --- |
| **Global Policy** | [`home/AGENTS.md`](home/AGENTS.md) + [`home/multi-agent-orchestrator.md`](home/multi-agent-orchestrator.md) | `~/.agents/AGENTS.md` (linked into `~/.codex/AGENTS.md`, `~/.gemini/config/GEMINI.md`, `~/.gemini/GEMINI.md`, `~/.pi/agent/AGENTS.md`, `~/.claude/CLAUDE.md`) | `~4.5 KB` |
| **Worker Contract** | [`home/worker.md`](home/worker.md) | `~/.agents/worker.md` (12-line transitive operator contract read on delegated kickoffs) | `0 B` until delegated |
| **Capability Manifest** | [`bin/refresh-capabilities.mjs`](bin/refresh-capabilities.mjs) + [`hooks/session-start.mjs`](hooks/session-start.mjs) | `~/.config/agent-capabilities/manifest.md` (+ bare `brain/index.md` links when present in `cwd`; never double-injects `box.md`) | `~1.5 KB` |
| **Mechanical Rule Gate** | [`rules/`](rules/) + [`hooks/rule-gate.mjs`](hooks/rule-gate.mjs) | `~/.agents/rules` + `PreToolUse`/`PostToolUse` hooks in Antigravity, Codex (auto-synced `trusted_hash` in `~/.codex/config.toml`), and Claude Code | `0 B` until tripped |
| **Curated Global Skills (26)** | [`skills/`](skills/) | `~/.agents/skills` (linked across `~/.codex/skills`, `~/.gemini/config/skills`, `~/.claude/skills`; curated 12-skill subset in `~/.pi/agent/settings.json`) | `~4.5 KB` frontmatter |
| **Opt-In Stack Packs** | [`packs/`](packs/) (`neon`, `one`, `nx`, `refactoring`, `architecture`) | Project-scoped on demand (never auto-loaded globally on Turn 0) | `0 B` globally |

## Curated 26 Global Skills (`skills/`)

- **Engineering, Verification & Fleet Coordination (10):**
  [`agent-browser`](skills/agent-browser/), [`codebase-design`](skills/codebase-design/) (+ `references/zoom-out.md`), [`council`](skills/council/), [`effect-4`](skills/effect-4/), [`grilling`](skills/grilling/), [`how`](skills/how/), [`simlock`](skills/simlock/), [`slop-audit`](skills/slop-audit/) (+ `references/converge.md`), [`t3-board`](skills/t3-board/), [`tdd`](skills/tdd/) (+ `references/prune-tests.md`).
- **UI & Design Engineering Core (16):**
  [`emil-ask-emil`](skills/emil-ask-emil/) (router + 35 progressive-disclosure guides in `references/*.md`), [`emil-component-design`](skills/emil-component-design/), [`emil-design-foundations`](skills/emil-design-foundations/), [`emil-fix-layout-shift`](skills/emil-fix-layout-shift/), [`emil-forms-and-inputs`](skills/emil-forms-and-inputs/), [`emil-get-creative`](skills/emil-get-creative/), [`emil-laws-of-ux`](skills/emil-laws-of-ux/), [`emil-prep-for-prod`](skills/emil-prep-for-prod/), [`emil-product-thinking`](skills/emil-product-thinking/), [`emil-prototype`](skills/emil-prototype/), [`emil-touch-and-accessibility`](skills/emil-touch-and-accessibility/), [`emil-ui-polish`](skills/emil-ui-polish/), [`emil-ui-review`](skills/emil-ui-review/), [`emil-unslop-code`](skills/emil-unslop-code/), [`emil-unslop-writing`](skills/emil-unslop-writing/), [`emil-writing-skills`](skills/emil-writing-skills/).

Business/strategy and personal workflow skills (`founder-*`, `aeo-strategist`, `i-have-adhd`, `socratic-tutor`) live in Hermes (`~/.hermes/skills/` on `dev-hub`) rather than coding-agent contexts.

## Credits & Upstream Influences

Adapted from public work by **Emil Kowalski** (`emil-*` design engineering suite), **Matt Pocock** (`codebase-design`, `grilling`, `tdd`, `zoom-out`), **Vercel Labs** (`agent-browser`), **Callstack** (`simlock`), and **Peter Yang** (`no-ai-slop` voice principles folded into `emil-unslop-writing`).

## Installing & Syncing

```bash
cd ~/dev/skills
./install.sh
```

`./install.sh` is idempotent across macOS (`dev-hub`) and Linux (`spark-27d2`): it refreshes `manifest.md`, builds `~/.agents/AGENTS.md`, links `~/.agents/worker.md`, equips and prunes global skills, syncs `~/.pi/agent/`, wires hooks (including automatic Codex `trusted_hash` updates), and runs the full test suite (`npm test`).
