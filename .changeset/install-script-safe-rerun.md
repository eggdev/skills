---
"@eggdev/skills": patch
---

Make `install.sh` safe to run on a machine that already has agent config. The script now checks for `node` and `npm` first. It keeps an existing real `~/.claude/CLAUDE.md` and finishes the other steps, then prints how to adopt `home/AGENTS.md`. It stops before it changes a hook file when `~/.claude/settings.json` or `~/.codex/hooks.json` holds invalid JSON, where it used to overwrite the file. It exits with an error when the rule-gate tests fail. The README now gives the exact clone and `./install.sh` commands.
