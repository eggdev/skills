---
name: tdd
description: "Test-driven development at public seams via red-green vertical slices, real collaborators, and dead-test pruning."
---

# Test-Driven Development

TDD is the vertical `red -> green` loop at public module seams. Every test must earn its keep by guarding real caller-observable behavior and surviving internal refactors.

## Supporting References

- [tests.md](tests.md) - behavioral specification examples vs implementation-coupled tests
- [mocking.md](mocking.md) - boundary-only mocking rules (never mock internal modules)
- [references/prune-tests.md](references/prune-tests.md) - pruning tests that guard the past, nothing, or internal implementation

## Seams - Where Tests Go

A **seam** is the public boundary where callers observe behavior without reaching inside private state.
Identify the public interface and critical behavioral seams from the code and domain vocabulary, then start the red-green loop directly (do not pause to ask a human to approve test seams unless product requirements themselves are ambiguous).

## What a Good Test Is

Tests verify behavior through public interfaces, not internal structure:
- Reads like an executable specification ("user can checkout with a valid cart").
- Imports and runs real in-project collaborators; mocks only true external system boundaries (third-party HTTP APIs, payment/email providers, clocks, randomness).
- Computes expected values from an independent known-good literal or worked example, never by repeating the production formula.

## Anti-Patterns

- **Implementation-coupled:** mocks internal modules (`./`, `../`, `@/`), asserts private fields or helper call counts, or queries side channels instead of the public interface.
- **Tautological:** recomputes expected output with the same logic as the unit under test (`expect(add(a, b)).toBe(a + b)`) or asserts trivial placeholders (`expect(true).toBe(true)`).
- **Horizontal slicing:** writing a batch of speculative tests upfront before implementing any slice. Work in **vertical tracer-bullet slices** instead: one failing behavioral test -> minimal passing code -> repeat.

## Rules of the Loop

1. **Red before green.** Write one failing test at a public seam and observe it fail for the expected behavioral reason before changing production code.
2. **One vertical slice at a time.** Write only enough production code to pass the active failing test; add no speculative branches.
3. **Refactor against green behavioral tests.** Once the slice is green, simplify internals while tests stay green, and prune redundant or non-behavioral tests per [references/prune-tests.md](references/prune-tests.md).
