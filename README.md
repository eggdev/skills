# Skills & Agent Harness Policy (`@eggdev/skills`)

Canonical global instructions, transitive worker contract, mechanical rule-gate hooks, capability manifest generator, and 70 global skills across **Antigravity**, **Codex**, **Claude Code**, and **Pi (`qwen` / Spark Local)**.

## Architecture

| Layer | Source | Deployed To |
| --- | --- | --- |
| **Global Policy** | [`home/AGENTS.md`](home/AGENTS.md) + [`home/multi-agent-orchestrator.md`](home/multi-agent-orchestrator.md) | `~/.agents/AGENTS.md` (linked into `~/.codex/AGENTS.md`, `~/.gemini/config/GEMINI.md`, `~/.gemini/GEMINI.md`, `~/.pi/agent/AGENTS.md`, `~/.claude/CLAUDE.md`) |
| **Worker Contract** | [`home/worker.md`](home/worker.md) | `~/.agents/worker.md` (12-line transitive operator contract read on delegated kickoffs) |
| **Capability Manifest** | [`bin/refresh-capabilities.mjs`](bin/refresh-capabilities.mjs) + [`hooks/session-start.mjs`](hooks/session-start.mjs) | `~/.config/agent-capabilities/manifest.md` (+ bare `brain/index.md` links when present in `cwd`; never double-injects `box.md`) |
| **Mechanical Rule Gate** | [`rules/`](rules/) + [`hooks/rule-gate.mjs`](hooks/rule-gate.mjs) | `~/.agents/rules` + `PreToolUse`/`PostToolUse` hooks in Antigravity, Codex (auto-synced `trusted_hash` in `~/.codex/config.toml`), and Claude Code |
| **Global Skills (70)** | [`skills/`](skills/) | `~/.agents/skills` (linked across `~/.gemini/config/skills`, legacy `~/.gemini/antigravity/skills`, `~/.t3/userdata/providers/antigravity/*/config/skills.json`, `~/.codex/skills`, `~/.claude/skills`; curated 12-skill subset in `~/.pi/agent/settings.json`) |
| **Repo-Scoped Packs** | [`packs/`](packs/) (`neon` for `eggdev/neighborhood`, `architecture`, `refactoring/prune-tests`) | Project-scoped (never auto-loaded globally on Turn 0) |

## Global Skills (`skills/` — 70 total)

- **Engineering, Architecture, Verification & Fleet Coordination (12):**
  [`agent-browser`](skills/agent-browser/), [`codebase-design`](skills/codebase-design/), [`council`](skills/council/), [`effect-4`](skills/effect-4/), [`grilling`](skills/grilling/), [`how`](skills/how/), [`improve`](skills/improve/), [`improve-codebase-architecture`](skills/improve-codebase-architecture/), [`simlock`](skills/simlock/), [`slop-audit`](skills/slop-audit/), [`t3-board`](skills/t3-board/), [`tdd`](skills/tdd/) (+ `references/prune-tests.md`).
- **Nx & Monorepo Tooling (7):**
  [`link-workspace-packages`](skills/link-workspace-packages/), [`monitor-ci`](skills/monitor-ci/), [`nx-generate`](skills/nx-generate/), [`nx-import`](skills/nx-import/), [`nx-plugins`](skills/nx-plugins/), [`nx-run-tasks`](skills/nx-run-tasks/), [`nx-workspace`](skills/nx-workspace/).
- **Emil UI & Design Engineering Suite (51):**
  All 50 original `emil-*` design-engineering skills (`emil-animate`, `emil-animate-expo`, `emil-animation-vocabulary`, `emil-animations`, `emil-apple-design`, `emil-ask-emil`, `emil-ask-lapse`, `emil-ask-sonner`, `emil-borrow-a-brain`, `emil-break-ui`, `emil-build-a-tool`, `emil-choreograph`, `emil-color`, `emil-component-design`, `emil-design-eng`, `emil-design-foundations`, `emil-design-system-docs`, `emil-design-system-review`, `emil-design-system-setup`, `emil-design-vocabulary`, `emil-engineering-vocabulary`, `emil-find-animation-opportunities`, `emil-fix-layout-shift`, `emil-forms-and-inputs`, `emil-gestures`, `emil-get-creative`, `emil-improve-animations`, `emil-interaction-details`, `emil-interrupt-ui`, `emil-kitchen-sink`, `emil-learn-taste`, `emil-marketing-pages`, `emil-mobile-native`, `emil-package-my-work`, `emil-performance`, `emil-pick-ui-library`, `emil-prep-for-prod`, `emil-product-thinking`, `emil-prototype`, `emil-remove-animations`, `emil-review-animations`, `emil-surfaces`, `emil-touch-and-accessibility`, `emil-typography`, `emil-ui-polish`, `emil-ui-review`, `emil-unslop-code`, `emil-unslop-design`, `emil-unslop-writing`, `emil-writing-skills`) plus [`emil-laws-of-ux`](skills/emil-laws-of-ux/).

Business/strategy and personal workflow skills (`founder-*`, `aeo-strategist`, `i-have-adhd`, `socratic-tutor`) live in Hermes (`~/.hermes/skills/` on `dev-hub`), and **Neon** lives repo-locally inside `eggdev/neighborhood/.agents/skills/neon/`.

## Installing & Syncing

```bash
cd ~/dev/skills
./install.sh
```

`./install.sh` is idempotent across macOS (`dev-hub`, `MacBook Pro`) and Linux (`spark-27d2`): it refreshes `manifest.md`, builds `~/.agents/AGENTS.md`, links `~/.agents/worker.md`, equips and prunes global skills across every Antigravity surface (`~/.gemini/config/skills`, legacy `~/.gemini/antigravity/skills` migration, and T3 Code Antigravity provider `skills.json`), syncs `~/.pi/agent/`, wires hooks (including automatic Codex `trusted_hash` updates), and runs the full test suite (`npm test`). After syncing skills while an agent session is already open, run `/skills reload` in `agy` CLI or refresh the Antigravity provider in T3 Code (`Settings > Providers > Refresh`) to update slash-command menus immediately.
