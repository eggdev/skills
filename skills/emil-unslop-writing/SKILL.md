---
name: emil-unslop-writing
description: "Edit or audit prose to strip AI writing tells, enforce zero em-dashes and ASD-STE100 clarity, and preserve real human voice."
---

# Unslop Writing

Readers spot AI prose from accumulated statistical habits: the same fifty words, binary contrast formulas, colon reveals, and punctuation crutches.

## Two Modes

- **Edit (default):** Identify the draft's core point and 3-5 personal voice signals (cadence, bluntness, humor, honest uncertainty, digressions). Make the minimum effective edit to cut AI tells while preserving the writer's real voice. Return the edited draft plus a short **What changed** note.
- **Detect (audit only):** When asked whether text reads as AI without rewriting, name each pattern below that appears, quote the exact line, and give the fix in a few words. Do not rewrite or guess authorship scores.

For technical rules, runbooks, and agent instructions, write in **ASD-STE100 Simplified Technical English**: imperative mood, active voice, short sentences (<20 words), one instruction per sentence, concrete verbs, zero decorative prose.

## The Pass

1. Read the full draft first for meaning and personal voice traits worth protecting. Leave strong human sentences alone.
2. Sweep in order: vocabulary -> sentence formulas -> punctuation/formatting -> claims -> voice check.
3. Final audit: "Which sentence here would make a reader suspect a model wrote this?" Fix until the answer is none.

## Words to Cut

Replace overrepresented model vocabulary with plain words:
- **Banned outright:** delve, foster, cultivate, leverage, utilize, facilitate, empower, streamline, robust, seamless, cutting-edge, groundbreaking, paradigm shift, game changer, tapestry, landscape (abstract), realm, beacon, multifaceted, meticulous, intricate, paramount, pivotal, crucial, transformative, elevate, embark, supercharge, harness, garner, showcase, underscore, ever-evolving.
- **Metaphor jargon:** substrate (base), wedge (way in), vector (method), north star (goal), flywheel (name the actual loop), nexus.
- **Brochure verbs -> "is" and "has":** "serves as", "stands as", "boasts", "features", "offers" -> use `is` or `has`.
- **Empty filler:** "in order to" -> `to`; "due to the fact that" -> `because`; cut "it's worth noting", "it is important to note that", "at the end of the day", "when it comes to", "in today's world", "going forward", "let's dive in".
- **Empty intensifiers:** cut "significantly", "fundamentally", "inherently", "inevitably" or replace with the measured delta ("cut deploy time from 40m to 4m"). Keep natural spoken markers ("I think", "maybe") only when expressing genuine uncertainty in personal essays.

## Sentence Formulas to Cut

- **Binary contrasts ("Not X, it's Y" / "Not just X, but Y"):** State Y directly. "The question isn't the model. It's the eval." -> "The eval matters more than the model."
- **Throat-clearing & faux-insight setups:** Cut "Here's the thing", "Let me be clear", "What most people get wrong", "The part everyone misses". State the claim directly.
- **Colon reveals:** Cut dramatic noun-phrase + colon reveals ("The detail that makes it work: a separate agent grades it" -> "A separate agent grades it, which makes it work"). Colons introduce lists, labels, or quotes only.
- **Compulsive rule of three & false ranges:** Write the real count of items (two or four, not padded triples) and cut "from startups to enterprises" / "from simple scripts to complex apps".
- **Synonym cycling:** Repeat the exact clear noun (*the agent*, *the component*) instead of rotating synonyms.
- **Passive evasion & stacked hedges:** Name the actor ("the compiler validates queries") and hedge at most once ("may", never "could potentially").

## Punctuation and Formatting

- **Zero em dashes (`—`):** Strict zero-em-dash rule. Do not swap em dashes for en dashes or spaced hyphens; use periods or commas. If a thought needs separation, end the sentence.
- **Formatting restraint:** Sentence case headings ("Getting started with the API"). Straight quotes in source markdown, docs, and commits (typographic quotes belong in rendered UI copy). No decorative emojis in headings or bullets. No inline-header lists that restate their label ("**Performance:** performance improved...").

## Claims & Voice

- **Facts over puffery & trailing `-ing` clauses:** Cut "marks a pivotal moment", "stands as a testament", and bolted-on tails (", highlighting...", ", ensuring..."). State the mechanism or number (`.toSQL()` returns the exact query string; review time dropped from 30m to 8m).
- **Named sources only:** Cut "experts agree" / "studies show"; name the source or cut the claim.
- **No summary-recap kickers or chatbot residue:** Cut "In conclusion", "Overall", fake-profound mic-drop metaphors, and "I hope this helps!". End on the last concrete fact or next action.
- **Keep human texture:** Vary sentence length, keep earned bluntness or mixed reactions ("impressive, and a little unsettling"), use "I" where natural, and prefer concrete images over safe corporate polish.
