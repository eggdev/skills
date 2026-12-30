---
name: emil-writing-skills
description: "Author and prune SKILL.md files and agent instructions using decision procedures, <=180-char single-trigger frontmatter, and progressive disclosure."
---

# Writing Skills

A skill wrangles determinism out of a probabilistic model by fixing the **process** it walks every run, not the literal output. Every token in a global skill's frontmatter loads on Turn 0; every token in `SKILL.md` loads on invocation. Make every line change what the agent actually does.

See [references/glossary.md](references/glossary.md) for the full skill-design vocabulary.

## 1. Invocation & Crisp `<= 180`-Char Frontmatter

- **Model-invoked (default):** Omit `disable-model-invocation` so Antigravity, Codex, and Pi all discover the skill. Keep `description:` to **one single line `<= 180` characters**.
- **Front-load leading words, one trigger per branch:** State what the skill does and distinct trigger branches without synonym padding ("build features test-first... use TDD" is one branch written twice).
- **User-only exception:** Set `disable-model-invocation: true` *only* for manual mode switches that no agent or router skill ever invokes autonomously.

## 2. Information Hierarchy & Progressive Disclosure

Rank material on a three-rung ladder by how immediately every run needs it:
1. **In-skill steps (`SKILL.md`):** Ordered decision procedures and workflows. End each step with a **checkable, exhaustive completion criterion** ("every modified route recorded at 390px and 1440px", not "check routes") to prevent premature completion.
2. **In-skill reference (`SKILL.md`):** Core thresholds, tables, or rules needed across every branch of the skill. Co-locate each concept's rule, reasoning, and exception under one heading.
3. **Disclosed reference (`references/*.md`):** Deep catalogs, rare branches, templates, and sub-topic guides loaded on demand via explicit markdown pointers (`See [references/topic.md](references/topic.md) when...`). Inline what every run uses; push branch-specific bulk into `references/`.

## 3. Core Authoring Rules

1. **Encode process, not outcomes.** Replace "animations should feel smooth" with an explicit decision tree or numeric threshold (`UI transitions <= 300ms; exits ~20% faster than entrances`).
2. **Write down the why.** Bare rules get applied blindly where they don't belong. Pairing a rule with its physical or engineering reason (`start scale from 0.95, not 0, because real objects never pop from zero area`) lets the agent generalize accurately.
3. **Be strict, positive, and concrete.** Cut hedge words ("reasonably", "tasteful", "where appropriate", "try to avoid"). State the target behavior positively ("use periods or commas") rather than stacking negations, and anchor hard guardrails with exact numbers or "always"/"never".
4. **Recruit leading words.** Collapse multi-sentence restatements into sharp pretrained terms (*seam*, *vertical slice*, *tracer bullet*, *one-way door*) that anchor execution in minimal tokens.
5. **Kill no-ops and sediment.** Test every sentence: *does the model behave differently with this line than without it?* The model already knows what CSS transforms and git branches are. Delete default-true prose completely instead of trimming it.
6. **Test by running.** Run representative tasks with and without the changed lines; keep only edits that measurably improve decisions.

## Failure Modes to Diagnose

- **Premature completion:** Agent rushes past legwork -> sharpen the step's completion criterion first; split sequential phases only if ahead-of-time steps still cause rushing.
- **Duplication & sediment:** Same rule stated in multiple files or stale layers accumulated over time -> collapse to one single source of truth.
- **Sprawl:** `SKILL.md` exceeds ~150-200 lines -> push branch catalogs into `references/*.md`.
- **No-op / Negation backfire:** Vague advice ("be thorough") or elephant-naming prohibitions without a replacement action -> delete or rewrite as a concrete positive rule.
