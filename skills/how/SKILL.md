---
name: how
description: "Explain how a codebase subsystem works with clear architectural mental models, and optionally run cross-provider architectural critique."
---

# How

Explore the codebase to answer "how does X work?" questions. Produce clear architectural explanations at the level of a senior engineer onboarding onto a subsystem — enough to build a working mental model, not so much that it reads like annotated source code.

Two modes:

1. **Explain** (default) — explore the codebase and produce a clear explanation
2. **Critique** — explain first, then run independent critics across multiple providers to identify architectural issues

## Explain Mode

### Step 1 — Understand the Question and Assess Complexity

Parse what the user is asking about: a subsystem, a feature flow, an architectural overview, or a runtime trace. Identify the scope. If it is ambiguous, state your best interpretation before exploring instead of stalling on a question.

- **Simple** (a single module, small utility, or narrow question): skip explorer fan-out and run Step 2b directly.
- **Complex** (a subsystem spanning multiple files/services or a cross-cutting flow): spawn parallel read-only explorers first (Step 2a), then synthesize (Step 3).

When in doubt, lean toward the simple path — you can always spawn explorers if the direct pass hits a wall.

### Step 2a — Explore (complex questions only)

Decompose the question into 2–4 distinct exploration angles (e.g., data model/state, rendering/interaction, sync/storage boundary) so explorers do not duplicate work.

Spawn all explorers in parallel as read-only subagents using fast explorer seats (`qwen` `spark-local/muse-glimmer-1.5-30b` or `codex` `gpt-6-luna`, or your native read-only research subagent when staying on the active provider). Give each explorer `references/explorer-prompt.md` plus its assigned angle.

### Step 2b — Direct Explain (simple questions)

Explore and explain in one pass (either directly or via one read-only subagent on the active orchestrator / `codex` `gpt-6.3-astra` / `antigravity` `gemini-4-neon`), following `references/explainer-prompt.md`.

### Step 3 — Synthesize (complex questions only)

Synthesize all explorer findings into one coherent architectural explanation following `references/explainer-prompt.md`. Reconcile overlaps and resolve contradictions by reading the code directly.

### Step 4 — Present

Present the explanation with whichever sections fit:

- **Overview** — 1–2 paragraphs: what it is, what it does, why it exists.
- **Key Concepts** — central types, services, or abstractions.
- **How It Works** — step-by-step flow in concrete prose referencing real files and functions (add a Mermaid diagram only when it clarifies multi-component flow).
- **Where Things Live** — brief map of the entry-point files and folders.
- **Gotchas** — non-obvious traps, historical context, or sharp edges.

## Critique Mode

Triggered when the user asks for architectural issues, problems, or improvements — not just understanding.

### Step 1 — Explain First

Run Explain Mode first so every critic shares an accurate map of the code.

### Step 2 — Spawn Cross-Vendor Critics

Launch independent read-only critics in parallel across distinct active providers (e.g., `codex` `gpt-6.3-astra`, `antigravity` `gemini-4-neon`, and optionally `qwen` `spark-local/muse-glimmer-1.5-30b`). Give each critic:

1. The explanation from Step 1
2. The relevant file paths (to verify against actual code)
3. `references/critic-prompt.md` and `references/critique-rubric.md`

### Step 3 — Lead Judgment

Triage every finding pragmatically:

- **Act on** — architectural problems worth fixing now
- **Consider** — real concerns with unclear cost/benefit
- **Noted** — valid low-priority observations
- **Dismissed** — wrong, missing context, or style preference

Present the explanation first, then the critique verdict below it.
