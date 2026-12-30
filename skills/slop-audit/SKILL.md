---
name: slop-audit
description: "Run an exhaustive zero-sampling codebase slop, dead-code, and latent-bug audit with adversarial consumer defense and exact line deduplication."
---

# Slop Audit

Audit an entire codebase for LLM-generated slop and latent bugs without sampling, without false-positive deletions, and without double-counting lines.

## Hard Rules

1. **Read-only until asked to fix.** Never modify repository files during the audit. Write intermediate shards, catalogs, and reports only to a scratch/artifact directory. Users approve risk and scope before any deletions land.
2. **Never sample.** Enumerate and read 100% of tracked source and test files in full. Sampling misses isolated dead subsystems, one-off legacy shims, and real bugs hiding in cold files.
3. **Every finding faces an adversarial defender.** Never report a finding from Phase 1 directly. Imports alone miss config files, dynamic loaders, framework conventions, platform twins, and external consumers.
4. **Count every removable line at most once.** Merge overlapping line spans and subtract canonical copies in code, never by hand estimation. Inflated line counts destroy trust in the audit.
5. **Persist every shard to disk.** Fan-out audits touch hundreds or thousands of files; saving per-shard JSON to scratch makes the run resumable across retries, timeouts, or context compaction.

## Workflow

Walk these four phases in order. Do not skip a phase.

### Phase 1 — Ground & Build the Slop Catalog

1. **Read repository requirements first** (`AGENTS.md`, `CLAUDE.md`, project intent/architecture docs, CI workflows, linter/dead-code configs). Record deliberate invariants and features marked as intentionally kept — these become hard constraints for Phase 2 defenders.
2. **Build the catalog** from [references/catalog.md](./references/catalog.md) and run targeted web searches for current LLM slop patterns specific to the repository's stack (language, framework, test runner). Add any stack-specific anti-patterns to a saved `catalog.md` in scratch.
3. **Enumerate the exact audit scope** from git-tracked files (`git ls-files`). Exclude only non-code artifacts (lockfiles, binaries, images, vendored dependencies, generated build outputs, applied SQL migrations). Record the exact file count, line count, and exclusion rules so the report proves 0% sampling.

### Phase 2 — Full-File Fan-Out Audit (Zero Sampling)

Partition 100% of audited source and test files into bounded shards (~15–30 files or ~2,000–4,000 lines per shard, grouped by directory/module so cross-file duplicates inside a module are visible to one worker).

Fan out across shards using a dynamic workflow (`run_workflow` when available) or parallel subagents. Give every worker:
- The saved `catalog.md` categories (10 slop categories + `REAL_BUG`).
- Its exact list of file paths.
- Strict instructions to read **every file in full** (never skim or truncate) and emit structured JSON per finding:
  - `file`, `start_line`, `end_line`, `category`, `title`, `claim`, `related_files`, `risk` (`low` | `medium` | `high`).
- Save each shard's JSON output to scratch before moving on. Verify 100% of enumerated files were covered; re-run any failed shard until coverage is 100%.

### Phase 3 — Adversarial Defense Verification

Collect all Phase 2 findings (assign stable IDs `V0001..VNNNN`), batch them by module/subsystem, and send every finding to an independent defense worker whose **only job is to prove the code is needed**.

Every defense worker must check all of the following before confirming a finding:
- Static imports across the entire repo (`rg` / grep), including re-exports and barrel files.
- Config files (`package.json`, `nx.json`, `tsconfig*.json`, linter/dead-code configs, bundler/metro/vite/webpack configs, CI workflows, git/agent hooks).
- Dynamic loading, reflection, string-based route/handler registration, CLI entry points, cron/job registries, and generators.
- Platform/framework conventions (e.g., `.native.ts`, `.server.ts`, file-based routes, platform-parity twins, schema/wire compatibility).
- External consumers: published packages, API/webhook/mobile clients that ship on older versions, forks, or documented product intent.
- Hard invariants and behavioral tests: never mark a real invariant guard as slop.

Every finding receives exactly one verdict with evidence:
- `CONFIRMED_SLOP` — proven removable or consolidatable without breaking any live consumer or requirement.
- `REAL_BUG` — genuine defect (logic, concurrency, security/tenant isolation, crash, data corruption, broken recovery) discovered during the read.
- `KEPT_NEEDED` — defender proved a live consumer, convention, invariant, or product requirement; drop from removable counts and record why.
- `UNCERTAIN` — external consumer or product requirement cannot be confirmed from the repo; report separately, never count as safe to delete.

### Phase 4 — Deterministic Deduplication & Report

Run a script (Python/Bun/Node) over the verified JSON — never sum numbers manually:

1. **Keep `REAL_BUG` separate** from removable slop lines; group bugs by severity (`high`, `medium`, `low`).
2. **Merge overlapping line spans** within each file: represent each file's confirmed slop lines as a set of line numbers so overlapping findings never double-count a line.
3. **Zero out canonical copies in `DUPLICATE_LOGIC` clusters:** when the same logic appears in N files (e.g., `a.ts`, `b.ts`, `c.ts`), keep 1 canonical copy as the single source of truth and count only the N − 1 redundant copies toward removable lines. Record the canonical IDs explicitly so later cleanup never deletes all N copies.
4. **Deliver the report** with:
   - Scope proof (total files read, total lines read, 0% sampled, exclusions).
   - Summary table by slop category: findings, files, deduplicated removable lines, risk breakdown.
   - Risk-tiered breakdown (`low` / `medium` / `high`) and top hotspot directories/files.
   - Real bugs found, ordered by severity with `file:line`, root cause, and impact.
   - Notable `KEPT_NEEDED` rejections (proving adversarial defense caught traps) and any `UNCERTAIN` items needing an owner decision.

## Follow-Up Execution (Only When the User Asks)

### Fixing confirmed findings (`"fix them"` / `"clean it up"`)

1. Partition verified items into **disjoint slices** by architecture boundary (e.g., backend bugs first, then UI/design system, apps/features, tooling/lint, backend slop) so parallel lanes never edit the same file and every PR stays under repository size limits.
2. Never delete any canonical copy recorded in Phase 4 or any `UNCERTAIN` / product-intent-protected file without explicit user approval.
3. Run parallel edit-only lanes with targeted tests per slice, followed by one unified integration and full validation pass per PR.

### Preventing recurrence (`"turn into checks/lint"`)

Rank new mechanical checks by the actual slop categories that dominated the audit (in most repos, `DEAD_CODE` + `DUPLICATE_LOGIC` account for 80–90% of removable lines):
1. **Production-only dead-code pass** — run the dead-code tool with test/spec plugins and test-entry globs disabled so dead production files cannot be kept alive solely by unit tests.
2. **Token-level clone ratchet** — detect duplicated non-comment token blocks above a line/token threshold with a baseline file that fails on new clones and auto-lowers as clones shrink.
3. **Config & allowlist path check** — assert every literal file path in linter, dead-code, and guardrail configs exists on disk.
4. **Type-assertion & type-aware lint ratchets** — ban `as` casts in tooling/scripts as well as product code, and ratchet type-aware checks (`no-unnecessary-condition`, `no-floating-promises`).
5. **Test & silent-catch lint rules** — ban tautological/conditional-only/existence-only tests, test sleeps/retries, and empty or constant-returning silent catches.
6. **Domain invariant checks** — turn recurring `REAL_BUG` classes (e.g., missing tenant predicates on DB writes, unlocked transactional updates) into static AST or repo-scanner checks.

## Consumer-Evidence Cleanup (`converge`)

When executing authorized dead-code or complexity cleanup after an audit, apply the consumer-tracing protocol in [references/converge.md](references/converge.md).
