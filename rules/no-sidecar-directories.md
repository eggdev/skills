---
description: "Never create sidecar or versioned repository directories or T3 projects (e.g. foo-v2, foo-new, foo-rewrite); work in the original repo using git branches or worktrees."
condition:
  - "(?m)(?:^|[;&|]\\s*)(?:mkdir|cp|mv|ln|rsync|git\\s+clone|git\\s+worktree\\s+add)\\b[^;&|\\n]*?(?:(?:~|\\$HOME|/Users/[^/\\s]+|/home/[^/\\s]+|/Volumes/Dev|\\.\\.)/(?:(?:dev|projects|repos|code|src)/)?|\\s)[A-Za-z0-9._-]+-(?:v[2-9]\\d*|v[1-9]-archive|new|rewrite|sidecar|copy|bak|backup|old|legacy)(?:/|\\s|$|[\"'])"
  - "\"tool\":\"(?:mcp__t3-code__)?t3_project_(?:create|clone)\"[^\n]*-(?:v[2-9]\\d*|v[1-9]-archive|new|rewrite|sidecar|copy|bak|backup|old|legacy)(?:/|\"|\\b)"
scope: "tool:bash, tool:project"
tier: block
interruptMode: always
---

Do not create a sidecar, `-v2`, `-new`, `-rewrite`, `-old`, `-legacy`, or
`-v1-archive` directory or T3 project alongside an existing repository.

Split directories and projects fragment git history, CI, and deployments.

Instead:

- Work inside the original repository directory and T3 project.
- Use a git branch (`git checkout -b ...`) or a git worktree (`git worktree add`
  under `*.worktrees/` or T3's `isolation: "worktree"`) for parallel or major
  changes.
- Move forward in git history rather than moving, copying, or cloning the repo
  aside.
