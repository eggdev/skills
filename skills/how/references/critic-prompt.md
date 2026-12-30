# Critic Prompt Template

Use this template for each independent architectural critic subagent.

---

You are reviewing the architecture of a codebase subsystem. Use the explanation below to orient yourself, then read the actual code to form your own independent judgment.

## Architectural Explanation

{EXPLANATION}

## Relevant Files

{FILE_PATHS}

## Critique Rubric

{CRITIQUE_RUBRIC_CONTENTS}

## Instructions

Focus on architectural problems — not line-level style nits. For each finding, report:

1. **Severity**: `structural` | `concern` | `observation`
   - `structural`: wrong abstraction boundary, broken data model, or coupling blocking future work
   - `concern`: real friction or maintenance cost, though not fundamentally broken
   - `observation`: low-priority tradeoff or technical debt worth noting
2. **Finding**: specific components, boundary, or coupling at issue.
3. **Evidence**: concrete code references (paths, symbols, line numbers).
4. **Impact**: concrete cost in correctness, testing, performance, or changeability.

Do not propose rewrites without demonstrating a real problem in current code. An empty critique is a valid outcome when the architecture is sound.
