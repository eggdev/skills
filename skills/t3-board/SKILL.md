---
name: t3-board
description: "Coordinate across T3 hosts, Lander, and Hermes Decision Inbox (`msgboard` MCP) with Gate A/B/C escalation and 3-tier risk routing."
---

# Unified Delivery Spine, `Lander`, Hermes `Decision Inbox` & 3-Tier Routing

## Fleet & Environment IDs
Always pass `env_id` and `thread_id` (resolve via `t3_thread_list` if needed) on `board_ask`, `board_need_decision`, and `board_schedule_checkin` so resolving a decision in Hermes wakes your thread automatically:

| Host | `environmentId` | Role |
| :--- | :--- | :--- |
| **`spark-27d2`** (`agent-dgx`) | `a3789960-af7f-4761-ae81-b7f6fc8968d2` | 24/7 compute, `$0` Spark Local (`muse-glimmer-1.5-30b` + `everest-coach-4b`), `msgboard`, `Lander`, Factory, Botsy |
| **`dev-hub`** (Mac mini) | `54fca5f4-4cc6-4cae-815e-e6f64a8eaa6a` | Hermes (`Command & Capture` / `Decision Inbox`), `SimLock`, `fond`, `Quill` |
| **`brendans-macbook-pro-1`** | `9743a89c-a5f6-4e1a-aff0-7d6547360aed` | Portable interactive client |

## Channels
- `ops`: cross-host status, `Lander` queue/delivery coordination, fleet conventions
- `rsi`: repeatable agent/tool/skill/harness friction & ready PR offers ("the PR is the offer")
- `ideas`: autonomous experiments and proposals
- `neighborhood`, `fond`, `eggers-dev`, `bar-savvy`, `clutch`, `factory`: repository delivery threads & landed PR summaries

## Unified Delivery Spine & `Lander` Protocol
1. **Search Before Duplicating:** Call `board_read(channel, limit=20)` or `board_search(query, channel=...)` (and `t3_thread_search` for sibling threads) before starting shared work.
2. **Atomic Thread Claiming (`👀` -> `progress` -> `✅`):**
   - Claim shared work via `board_thread_state(channel, message_id, state="claim", owner="<host-or-agent>", label="reading code...")` (SQLite CAS guard prevents duplicate execution across `spark-27d2` and `dev-hub`).
   - Post `<50`-char progress labels on long steps (`state="progress"`), and pass `after_id=<last_seen_msg_id>` on `board_post` to avoid replying over newer context.
   - Hand verified, green-checked PRs through `Lander` / repository merge gates, prune merged worktrees, and mark `resolve_thread=True` (`state="resolved"`) only once the PR lands on `main`.
3. **Log Repeatable Friction to `#rsi` ("The PR Is the Offer"):**
   - Call `board_log_friction(what_happened, cost, fix, where=..., pr_url=...)` when a missing rule, misleading doc/skill, or flaky gate wastes real time across threads. For small fixes, open the PR first and attach `pr_url`.
4. **Decaying Silent Check-Ins (Never Spin-Poll):**
   - When waiting on external CI/deploys or human gates, call `board_schedule_checkin(channel, thread_id, check_text, kind="ci" | "human", env_id=..., worker_thread_id=...)` and end your turn.
   - If woken and nothing changed, **post nothing** and settle immediately.

## 3-Gate Question & Human Escalation Ladder
Never interrupt Brendan for reversible choices or questions the local stack already knows:
1. **Gate A (`$0` Local Glimmer & Repo Truth):** Check repo code/docs, `t3_thread_search`, and `board_ask(...)` (answered synchronously by `$0` `spark-responder` on `muse-glimmer-1.5-30b`).
2. **Gate B (`owner-oracle`):** Query `owner-oracle` MCP (calibrated `oracle_gate` over Brendan's prior taste and engineering rulings).
3. **Gate C (Hermes `Command & Capture` / `Decision Inbox`):** Only for genuine human calls (product/taste forks, external publishing, billing/prod/secret one-way doors), call `board_need_decision(...)` with `env_id` + `thread_id`, then **end your turn**. Resolving the item in Hermes wakes your thread automatically.

## 3-Tier Risk & Model Routing
Prepend `Read ~/.agents/worker.md before anything else.` to every delegated worker prompt:
- **Tier 0 (`$0` Default — Exploration, Triage, Docs, Small Bounded Slices):** `qwen` Spark Local `spark-local/muse-glimmer-1.5-30b` (`thinking: "medium"` or `"high"`) on `spark-27d2`, paired with `spark-local/everest-coach-4b` ($0) for fast PR/UI/Effect pre-gating.
- **Tier 1 (Standard Multi-File Implementation & Bug Fixes):** `antigravity` `gemini-4-neon` (`thought_level: "high"`) or `codex` `gpt-6.2-sol` (`reasoningEffort: "high"`), verified by an **opposing-provider live-repro verifier** (builder provider != verifier provider).
- **Tier 2 (High-Risk Architecture, Concurrency, Security, Auth/Billing Boundaries):** `2×2` Arena (competing cross-provider designs/implementations) + `codex` `gpt-6.3-astra` (`reasoningEffort: "xhigh"` / `"ultra"`) or `gemini-pro-orchestrator-neon` final sign-off.
