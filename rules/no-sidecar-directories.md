---
description: "Never create sidecar or versioned repository directories (e.g. foo-v2, foo-new, foo-rewrite); work in the original repo using git branches or worktrees."
condition: "(?m)(?:^|[;&|]\\s*)(?:mkdir|cp|mv|ln|git\\s+clone)\\b[^;&|\\n]*?(?:~|\\$HOME|/Users/[^/\\s]+|/home/[^/\\s]+|/Volumes/Dev|\\.\\.)/(?:(?:dev|projects|repos|code|src)/)?[A-Za-z0-9._-]+-(?:v[2-9]\\d*|v[1-9]-archive|new|rewrite|sidecar|copy|bak|backup|old)(?:/|\\s|$|[\"'])"
scope: "tool:bash"
tier: block
interruptMode: always
---

Do not create a sidecar, `-v2`, `-new`, `-rewrite`, `-old`, or `-v1-archive`
directory alongside a repository.

Split directories fragment git history, CI, T3 projects, and deployments.

Instead:

- Work inside the original repository directory.
- Use a git branch (`git checkout -b ...`) or a git worktree (`git worktree add`
  or T3's `isolation: "worktree"`) for parallel or major changes.
- Move forward in git history rather than moving or cloning the repo aside.
