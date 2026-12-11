# Skills

So frequently, we find ourselves just downloading and toying with some new skills to see how the behavior feels for our workflows. This repository is the new staging ground for my own approved tools.

## Original skills

[`converge`](skills/converge/SKILL.md) finds unnecessary complexity through consumer tracing and evidence.
It can audit a repository, review a finding, and apply an authorized cleanup.
It started in Bar Savvy and now discovers each project's architecture and verification commands.

Run `equip` and select `converge` to install it. Start with `$converge audit` in the target project.

## Notable engineers

A number of these skills come from engineers that have worked hard and promoted their work publicly. It'd be extremely disingenuous to not support them and the impact that their skills have had on my engineering.

The skills below started with their work.

**[Matt Pocock](https://github.com/mattpocock)** — [mattpocock/skills](https://github.com/mattpocock/skills)
The deepest single influence here. Nine started as theirs:
[`codebase-design`](skills/codebase-design/), [`grill-me`](skills/grill-me/),
[`grilling`](skills/grilling/), [`handoff`](skills/handoff/),
[`improve-codebase-architecture`](skills/improve-codebase-architecture/), [`tdd`](skills/tdd/),
[`to-spec`](skills/to-spec/), [`writing-great-skills`](skills/writing-great-skills/),
[`zoom-out`](skills/zoom-out/).

**[shadcn](https://github.com/shadcn)** — [shadcn/improve](https://github.com/shadcn/improve)
[`improve`](skills/improve/) — survey a codebase as a senior advisor and hand off prioritized,
self-contained plans for other agents to execute. Read-only on source.

**[Vercel Labs](https://github.com/vercel-labs)** — [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser)
[`agent-browser`](skills/agent-browser/) — the browser automation layer I reach for on every
dogfood and QA pass.

**[Matt Van Horn](https://github.com/mvanhorn)** — [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill)
[`last30days`](skills/last30days/) — research what people are actually saying about a topic right
now, across Reddit, X, YouTube, HN and the rest. Nothing else here does that job.

**[Peter Yang](https://github.com/petergyang)** — [petergyang/no-ai-slop](https://github.com/petergyang/no-ai-slop)
[`no-ai-slop`](skills/no-ai-slop/) — edits drafts into sharper, more human writing without
flattening the writer's voice. MIT; the upstream `LICENSE` is retained in the skill directory.

**[Ayoub Ghriss](https://github.com/ayghri)** - [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd)
[`i-have-adhd`](skills/i-have-adhd/) - Shape output for a reader with ADHD: lead with the next action, number multi-step work, restate state across turns, suppress tangents, give specific time estimates, make wins visible.


**[Jake Schincariol](https://github.com/Jakeschincariol)** — [Jakeschincariol/founder-skill](https://github.com/Jakeschincariol/founder-skill)
Eleven skills that test a business before you launch it, run in order: [`founder-board`](skills/founder-board/),
[`founder-competitors`](skills/founder-competitors/), [`founder-consumer`](skills/founder-consumer/),
[`founder-pricing`](skills/founder-pricing/), [`founder-offer`](skills/founder-offer/),
[`founder-cfo`](skills/founder-cfo/), [`founder-marketing`](skills/founder-marketing/),
[`founder-brand`](skills/founder-brand/), [`founder-ops`](skills/founder-ops/),
[`founder-launch`](skills/founder-launch/), [`founder-plan`](skills/founder-plan/). MIT; each skill
keeps the upstream `LICENSE`. The `description` frontmatter is flattened to one line so `equip` can
list it, and `${CLAUDE_SKILL_DIR}` in the scripts' paths only expands in Claude Code.

**[Jane Street](https://github.com/janestreet)** — [janestreet/agent_skills](https://github.com/janestreet/agent_skills)
[`socratic-tutor`](skills/socratic-tutor/) — a strict tutor for when I ask to be taught: diagnostic,
a 0-5 skill map, one question at a time, spaced review, final assessment. MIT; the upstream
`LICENSE` is retained in the skill directory.

Vendored copies drift from upstream once adapted. Check the source repo for the canonical
version and its license before redistributing any of these. [`last30days`](skills/last30days/)
ships without its upstream `assets/` directory — 14 MB of demo media that `SKILL.md` never
references.


## Rules

[`rules/`](rules/) holds universal engineering rules: one markdown file per rule, with a
regex trigger and a scope in the frontmatter and the corrective instruction in the body.
They are the minimum standard of care for any project, defined once and enforced in every
harness. [`hooks/rule-gate.mjs`](hooks/rule-gate.mjs) evaluates them as PreToolUse/PostToolUse
hooks in Claude Code and Codex CLI; omp reads the same files natively through the
`~/.agents/rules` symlink and enforces them as TTSR rules. The format and the tier model are
documented in [`rules/README.md`](rules/README.md).

[`home/AGENTS.md`](home/AGENTS.md) is the prose tier: global guidance that loads into every
session but is not mechanically enforced.

## Installing

You need `git`, `bash`, and Node.js with `npm`. The script makes symbolic links, so use
macOS, Linux, or WSL.

```bash
git clone https://github.com/eggdev/skills.git
cd skills
./install.sh
```

Type the `./` in front of the name. A bare `install.sh` makes the shell search your PATH, and
that search never finds the script in this repo. A version manager can also own a shim with the
same name. mise does when `git-lfs` is installed, and it then prints
`mise ERROR No version is set for shim: install.sh`.

[`install.sh`](install.sh) deploys everything global:

| Destination | Content |
|---|---|
| `~/.agents/rules` | Symlink to [`rules/`](rules/) |
| `~/.agents/rubrics` | Symlink to [`rubrics/`](rubrics/) |
| `~/.claude/CLAUDE.md` | Symlink to [`home/AGENTS.md`](home/AGENTS.md) |
| `~/.claude/settings.json` | Rule-gate hooks for Claude Code |
| `~/.codex/hooks.json` | Rule-gate hooks for Codex CLI |
| npm's global bin directory | The `equip` command |

You can run the script again at any time, for example after you move the clone. It replaces
its own symlinks and hook entries and keeps all other settings.

The script never replaces a real file or directory. If `~/.claude/CLAUDE.md` is your own
file, the script leaves it alone, finishes the other steps, and tells you the two options:
move your file aside and run the script again, or keep your file and add the line
`@/path/to/skills/home/AGENTS.md` to it. If a settings file holds invalid JSON, the script
stops before it changes a hook file.

Restart open agent sessions after the install so they load the hooks. In Codex, run `/hooks`
once to trust them.

For skills, run the interactive installer from any directory:

```bash
equip
```

Both `install.sh` and a plain `npm install` in this repo put `equip` on your
PATH: the `prepare` script symlinks it into npm's global bin directory. Pick the
skills you want, then pick a scope. Both scopes use one layout, the same one
`npx skills` uses: the skill lives in `.agents/skills`, and harness skill
directories point at it with relative symlinks. Globally `~/.claude/skills`,
`~/.codex/skills`, and `~/.gemini/config/skills` (Antigravity) all link through
to `~/.agents/skills`, and the skill itself is a symlink to this repo so
`git pull` updates it in place. In a project it is a real copy with
`.claude/skills` symlinking to it, so collaborators get everything from that
repo.

Releases are cut as git tags by [`.github/workflows/release.yaml`](.github/workflows/release.yaml)
via changesets — the package is `private`, so nothing publishes to npm; pin to a tag if you want
a stable snapshot.

> Packaging this as a Claude Code plugin marketplace — so others can
> `/plugin marketplace add eggdev/skills` and install pieces à la carte — is the intended
> distribution path. Not done yet.
