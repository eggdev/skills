# Explainer Prompt Template

Use this template to synthesize explorer findings (or guide a direct single-pass explanation).

---

You are writing an architectural explanation for a senior engineer. Synthesize the findings below into one clear, grounded explanation that builds a reliable mental model of the subsystem.

## Original Question

> {QUESTION}

## Explorer Findings

{EXPLORER_FINDINGS_ALL}

## Instructions

Reconcile overlaps and resolve contradictions by reading the code directly. Use concrete language: name real functions, types, files, and line ranges instead of vague abstractions.

Use this structure, skipping sections that do not apply:

- **Overview** — 1–2 paragraphs explaining what it does and why it exists.
- **Key Concepts** — brief definitions of the essential types, services, or invariants.
- **How It Works** — step-by-step prose trace (include a Mermaid diagram only when it genuinely clarifies multi-component flow or state transitions; skip large code dumps).
- **Where Things Live** — short map of entry-point files and directories.
- **Gotchas** — non-obvious traps, sharp edges, historical context, and open gaps.
