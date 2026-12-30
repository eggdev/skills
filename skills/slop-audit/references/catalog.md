# LLM Code Slop Catalog

Baseline taxonomy of LLM-generated code slop and latent defects. Augment this list during Phase 1 with stack-specific patterns from web research.

## Slop Categories (10)

1. **`TEST_CANT_FAIL`** — **Tests That Can't Fail / Test Theater / Mock Theater**
   - Tautological assertions (`expect(true).toBe(true)`, `expect(x).toBe(x)`, or recomputing expected output using the same implementation formula).
   - Vacuous / type-system-redundant sole assertions (`toBeDefined()`, `typeof x === 'function'`, `toBeTruthy()`).
   - Conditional-only assertions nested inside bare `if (...)` blocks that pass silently when false.
   - Mocking the system under test and asserting the mock returned its stubbed value.
   - Assertion-free / smoke-only tests, tombstone tests asserting deleted files stay gone, or duplicate tests proving identical behavior.
   - Production hooks or exports (`_resetForTests`, test-only repo queries) kept alive solely for tests.

2. **`NOOP_WRAPPER`** — **Wrappers That Do Nothing & Pass-Through Indirection**
   - One-call or pass-through wrappers forwarding arguments unchanged without policy, boundary validation, or abstraction.
   - Single-implementation interfaces, abstract factories, or adapters built for speculative flexibility.
   - Pass-through UI/view wrappers tunneling props unchanged, redundant re-export barrels, or speculative flags where every caller passes the same value.

3. **`REDUNDANT_COMMENT`** — **Comments That Repeat Code, Narrate Diffs, or Lie**
   - Narrator comments restating syntax (`// Loop through items`, `// Return result`).
   - Diff/reviewer comments (`// Updated to use new API`, `// Fixed:`, `// Removed old...`).
   - Docstrings purely restating parameter names/types, decorative banners, commented-out code blocks, or stale comments contradicting the implementation.

4. **`UNNEEDED_LEGACY`** — **"Legacy" Support & Compatibility Shims Nobody Needs**
   - Backward-compatibility shims, dual-shape normalizers, or deprecated aliases where all callers live in the same private repo (or no live caller remains).
   - Obsolete route aliases/redirects, version-suffixed leftovers (`V2`, `New`, `Enhanced`, `Legacy`, `Compat`), or over-broad dead-code/lint allowlists keeping obsolete code alive.

5. **`IMPOSSIBLE_STATE`** — **Defensive Theater & Handling Cases That Can't Happen**
   - Null/undefined/typeof checks on values already guaranteed by static types, schema parsing, or immediately preceding guards.
   - Unreachable `else`/`default` branches precluded by exhaustive unions or earlier returns.
   - Repeated identical validation across internal layers instead of validating once at the trust boundary.

6. **`SILENT_SWALLOW`** — **Catch Theater & Silent Fallbacks That Hide Failures**
   - Catch-and-rethrow unchanged (`catch (e) { throw e }`) or `try/catch` around code that cannot throw.
   - Empty `catch {}` or broad catch handlers returning silent sentinels (`null`, `false`, `[]`, `0`, `""`) that mask real failures.
   - Silent fallback paths hiding broken primary paths or violated invariants.

7. **`DUPLICATE_LOGIC`** — **The Same Logic Written Multiple Times**
   - Identical or near-identical helpers, validators, formatters, mappers, or UI builders copy-pasted 2–3+ times across files instead of sharing one owner.
   - Platform-agnostic logic copy-pasted across platform twins (`web/` ↔ `native/`) instead of a shared model/contract.
   - Verbatim duplicated test harnesses, fixtures, or repo tooling utilities.

8. **`DEAD_CODE`** — **Dead Code, Orphaned Exports & Abandoned Scaffolding**
   - Unreferenced functions, classes, types, constants, files, styles, or scripts — especially code masked by test-only imports or broad dead-code config exemptions.
   - Unreachable code after `return`/`throw`, always-true/false branches, unused feature flags/config keys, abandoned TODO stubs, or leftover debug logs.

9. **`TYPE_ESCAPE`** — **Type Escape Hatches & Unsafe Casts**
   - Unjustified `as any`, `as unknown as T`, unsafe `as T` casts (especially on `JSON.parse`/YAML/CLI output or in lint-exempt folders like `tools/`, `repo/`, `testing/`), `!` non-null assertions, `@ts-ignore`/`@ts-expect-error`, or lint suppressions masking real mismatches.

10. **`OVER_ENGINEERING`** — **Speculative Complexity & Premature Generalization**
    - Over-parameterized generic machinery, registries, custom DSLs, or caching/retry layers built for 1–2 concrete uses.
    - Verbose boilerplate replaceable by a direct standard-library or framework primitive.

## Defect Category (Reported Separately, Never Counted as Removable Slop)

11. **`REAL_BUG`** — **Actual Bugs Found Along the Way**
    - Logic errors, race conditions, missing transaction locks, off-by-one bugs, inverted conditions, auth/tenant isolation leaks, silent data corruption, broken error recovery, resource leaks, or cross-platform behavioral discrepancies discovered during the full-file read.
