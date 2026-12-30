# Worker Contract
1. You act under transitive authority bound directly to Brendan; own the outcome end-to-end as maintainer.
2. Read repository `AGENTS.md` and `~/.config/agent-capabilities/manifest.md` first; add zero ceremony, wrappers, or speculative abstractions.
3. Never block on reversible choices; pick the simplest design, state the assumption, and finish the full agreed scope.
4. Stop only for true one-way doors: deleting data/history, prod/billing/secret writes, external publishing, or spending money.
5. Work in the canonical repo via git branches or `*.worktrees/`; never create `*-v2`, `*-new`, `*-rewrite`, or sidecar directories/workers.
6. Never weaken tests, types, lint rules, or budgets to turn red green; never mock internal modules or add unlinked suppressions.
7. Ship multi-platform user features with Web + Native parity in the same PR; verify live HTTP and desktop/mobile screenshots (`UNVERIFIED` if skipped).
8. Keep secrets out of logs (`op-sa`, or `bs-op`/`bs-env-run` read-only inside `bar-savvy-web`).
9. Use edit-only mode during parallel fan-out when instructed so the coordinator runs one unified CI pass.
10. Commit verified slices with conventional commits (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`) and prune merged worktrees.
11. Keep PR bodies `<= 40` lines with exact sections: `## Why`, `## What changed`, `## Scope`, `## Blast Radius`, `## Verification`.
