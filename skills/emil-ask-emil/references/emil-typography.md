# Typography

Nearly everything an interface communicates travels through text, and browsers set text badly by default in predictable ways: lines run too long, digits jitter as they tick, underlines slice through descenders, a fake bold sneaks in when a weight file is missing. The remedies are small and mechanical once you can name them — this skill names them. Context decides which rule applies: a data cell, a hero headline, a form hint and an essay paragraph each deserve their own treatment, so never flatten them into a single recipe.

**Stay inside the project's styling idiom.** Before proposing any change, identify how the codebase expresses styles — Tailwind utilities, vanilla CSS, CSS Modules, styled-components, StyleX — and phrase every fix in that same idiom. [tailwind-map.md](tailwind-map.md) translates each declaration in this skill into its Tailwind utility for exactly this purpose. A typography fix is never a justification for bolting a second styling approach onto a codebase.

## Reference files

Open the file that matches the problem at hand:

- [typefaces-and-formats.md](typefaces-and-formats.md) — picking and pairing families, file formats, why equal font sizes look unequal
- [font-capabilities.md](font-capabilities.md) — variable axes, OpenType features, stylistic sets, small caps, numerals
- [scale-and-rhythm.md](scale-and-rhythm.md) — building a size scale, leading, tracking, cropping built-in space with `text-box`
- [line-behavior.md](line-behavior.md) — measure, wrap modes, truncation, character choice, language and direction
- [polish-and-accessibility.md](polish-and-accessibility.md) — underlines, selection, carets, decorative treatments, size and contrast floors
- [tailwind-map.md](tailwind-map.md) — every property above, translated to Tailwind

## The rules

### Files and features

**Ship `woff2` and nothing else.** It carries Brotli compression and every browser that matters accepts it. `woff` earns a place only when truly ancient browsers are a hard requirement; `ttf` and `otf` are uncompressed desktop formats that don't belong on a web server. Loading strategy — preloading, `font-display`, fallback metrics — lives in `/emil-performance`.

**Forbid synthesized styles.** Ask for a bold or italic you never loaded and the browser fabricates one by thickening or slanting the real glyphs. That's an emergency fallback, not a rendering mode you want. Declare `font-synthesis: none` so a missing file surfaces as an obvious regression instead of a quietly ugly imitation.

**Reach for the high-level property before the raw tag.** Write `font-weight: 620`, never `font-variation-settings: "wght" 620`; `font-optical-sizing: auto`, never a hand-set `"opsz"`; `font-variant-numeric: tabular-nums`, never `font-feature-settings: "tnum" 1`. High-level properties still do something sensible when a fallback font renders; the low-level ones silently stop working. The escape hatches exist solely for what has no property of its own — a custom axis like Fraunces' `"WONK" 1`, or a numbered stylistic set like `"ss03" 1`.

**Fixed-width digits on anything that updates.** Most fonts draw a narrow 1 and a wide 4, so a live timer, price or counter nudges its neighbors on every tick. `font-variant-numeric: tabular-nums` gives all digits one width and the jitter disappears.

### Hierarchy

**Two typefaces cover most products; treat three as the ceiling.** Marketing surfaces can afford more voice than product UI, but every added face, weight and size dilutes hierarchy instead of strengthening it. Pair for the surface's register before chasing contrast. In product UI and docs, start with one sans plus a mono: the sans carries every heading through size and weight, and the pairing work is fitting the mono to it by eye (`0.875em` is a starting point, not a guaranteed x-height match). Add a separate heading face only when the project's register gives a reason for it, not out of habit, and check that its optical size, weight and rendered proportions still establish clear hierarchy over the lede. Whatever you pair, never pick two lookalike sans-serifs — that reads as a version-control accident.

**Every size comes from a scale.** Define a small fixed set of sizes and treat departures from it as exceptions needing justification; scattered one-off values decay fast as a codebase grows. Solo, generic names such as `text-sm` are workable if the usage rules are written down. On a team, name steps after roles — `text-caption`, `text-body-lg` — because a role name enforces its own usage in a way a size name cannot. A ratio only seeds the scale: round each step to a whole pixel and keep the ones the page needs. Neighbors must differ at a squint — a page title sits well above its lede (about 1.75× or more) and adds weight; if a role drops weight, it needs more size to compensate.

**Leading shrinks as size grows.** Body copy reads best between `1.5` and `1.6`, a lede or 20–24px subhead around `1.35`–`1.5`, a 28–40px page title around `1.15`–`1.2`, and only true display type (48px and up) as tight as `1.05`–`1.1`. Faces with long descenders want the upper end. Always write line-height unitless so it tracks the font size — a hard-coded `24px` line-height breaks the moment the size changes.

**Tracking follows size.** Sans headings tighten as they grow: about `-0.01em` at 24px, `-0.02em` at 32px, `-0.03em` from 48px up; serifs need less. Small uppercase labels open up by `0.04`–`0.08em` and drop to `11`–`12px`, below all other text on the page: capitals fill the whole cap height and tracking widens them further, so a 13px uppercase label reads as large as 15px body text and outshouts the content it labels. Body text at reading sizes gets neither.

**Space by relationship, never evenly.** Tight heading leading removes air, so give it back as margin, and size each gap by how closely the two elements belong together: an eyebrow sits close to its heading (about 8px), the heading a little further from its lede (about 16px), and the biggest gap closes the intro before the content starts (24px or more). Equal gaps melt a header into one undifferentiated block.

### Lines and breaking

**Cap the measure.** The eye loses its return path on long lines. Hold reading columns to roughly 45–75 characters, with about 65 as the sweet spot — `max-width: 65ch` states that directly, and Tailwind's `max-w-prose` is defined as exactly `65ch`. A rem-based cap works too; what matters is that the cap exists and the rendered character count lands in range.

**Pick a wrap mode per role.** Headings get `text-wrap: balance`, which evens out the lines. Standfirsts and card descriptions get `text-wrap: pretty`, which stops a lone word from stranding on the last line. Body paragraphs get `pretty` at most, never `balance` — `balance` gives up after a handful of lines anyway, and balancing a full paragraph burns horizontal space for no reading benefit.

**Guard against overflow.** Anywhere a URL, token or user-supplied word could punch out of its box, add `overflow-wrap: break-word`. Anywhere a mid-label break would read as a bug — badges, buttons, key-value labels — pin it with `white-space: nowrap`.

**Truncation must leave a path to the full text.** One line: `white-space: nowrap`, `overflow: hidden`, `text-overflow: ellipsis`. Several lines: `display: -webkit-box`, `-webkit-box-orient: vertical`, `-webkit-line-clamp: N`, `overflow: hidden` (Tailwind's `line-clamp-N` emits exactly this; the unprefixed `line-clamp` isn't dependable yet). Either way you're hiding content, so when the hidden part carries meaning, expose it through a tooltip, a details view, or an expand affordance.

### Copy and characters

**Casing is presentation, not data.** Keep strings in natural sentence case and let `text-transform` shout or capitalize them. Copy typed in caps has to be rewritten at the next redesign; a transformed string just gets a new class.

**Type real punctuation.** Curly quotes in prose (code keeps straight ones), an en dash for spans like `Mon–Fri` or `1998–2004`, an em dash for asides, the single `…` character instead of three periods. Glue units to their values with `&nbsp;` (`42&nbsp;GB`), and mark legal break points inside long words with `&shy;`.

### Finish

**Thicken the underline.** The default underline, and most fonts' own metrics, come out as a 1px hairline that looks thin next to body text. Set it by hand: about `1.5px` thick (`text-decoration-thickness: 0.09em`), dropped clear of the baseline with `text-underline-offset: 0.2em`, `text-decoration-skip-ink: auto`, and a muted color that darkens to the text color on hover, so the link reads as a link without the line shouting. A dotted line (`text-decoration-style: dotted`) is the established cue for "hover for more" — abbreviations, defined terms. And if the underline animates in any way beyond a color fade, draw it as its own element; color is the only piece of a native underline that animates dependably.

**Treat selection as a design surface.** A tinted `::selection` quietly carries the brand into reading — keep the pairing legible. Put `user-select: none` on control labels, where selection reads as a glitch, and check that select-all captures only genuine content. On the web it stays on control chrome and never goes on `body`; desktop app shells (Electron, Tauri) are the one place selection is off by default, with copy-worthy content opted back in.

**Smooth once, at the root.** macOS lays ink on thick. Set `-webkit-font-smoothing: antialiased` and `-moz-osx-font-smoothing: grayscale` — Tailwind's `antialiased` covers both — a single time on the root layout and let inheritance do the rest.

**Write direction-neutral CSS.** Use logical properties wherever a physical one exists: `margin-inline-start` over `margin-left`, `text-align: start` over `left`. Declare `lang` so hyphenation dictionaries and quote styles resolve correctly, and put `dir="rtl"` on right-to-left content.

### Accessibility floors

**Inputs never dip below 16px on touch devices.** Mobile Safari auto-zooms the page into any focused field set smaller than `16px`. Size input text at `16px` and shrink only where the primary pointer is fine (`text-base pointer-fine:text-sm` in Tailwind v4.1+, `@media (pointer: coarse)` in plain CSS). Never gate it on a width breakpoint like `md:text-sm`: an iPad is wide and still zooms. Never patch this with `maximum-scale=1` in the viewport meta — Safari disregards it for pinch zoom while other browsers obey it and lock zooming out entirely, a WCAG failure.

**Respect the minimums.** Body copy sits at `16px`, the web's default for a reason. Dense UI text may drop to `14px` (controls, menus — though inputs keep `16px` on touch devices per the rule above), `13px` for captions, and almost never below `12px` (small uppercase labels at `11px` are the one exception). Contrast under WCAG AA: regular text needs `4.5:1` against its background; text at `24px` and up, or `18.66px` (14pt) and up in bold, may drop to `3:1`. Also assume readers will zoom, bump the root font size, or override line spacing — nothing should shatter when they do.

## Auditing existing code

When asked to review or fix typography in a codebase:

1. Detect the styling system first and phrase every fix in it.
2. Sweep the checklist below against the real text roles on screen — body, headings, labels, live numbers, inputs — not just the stylesheet.
3. Report findings grouped by file. Each finding is one bullet: where it is, what's wrong, the corrected declaration in the project's idiom, and which rule it serves.
4. Stay silent on rules the code already follows; a short list of true issues beats an exhaustive tour.
5. Fix with the smallest possible diff. Typography work should not restructure markup unless an animated underline or an expandable truncation genuinely requires an extra element.

## Fast diagnoses

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Layout twitches as a number ticks | Proportional figures | `font-variant-numeric: tabular-nums` |
| Bold looks smudged or too black | Weight file never loaded, browser faked it | Load the weight; set `font-synthesis: none` |
| Tapping a field on iPhone zooms the page | Input text under `16px` | `16px` unless the pointer is fine (`text-base pointer-fine:text-sm`) |
| Headline breaks seven words / one word | Default greedy wrapping | `text-wrap: balance` |
| Paragraph ends on a stranded single word | No orphan control | `text-wrap: pretty` |
| Underline slices through g, y, p | Skip-ink or position off | `text-decoration-skip-ink: auto`, `text-underline-offset: 0.2em` |
| Link underline looks thread-thin | Default 1px thickness | `text-decoration-thickness: 0.09em` (about `1.5px`) |
| Long URL blows out a card | No break opportunity | `overflow-wrap: break-word` |
| Weight change does nothing on some machines | Weight set via `"wght"` raw tag | `font-weight` |
| Text feels cramped in one component, airy in another | One-off sizes and line-heights | Route everything through the scale |
| Reading a paragraph feels like work | Measure far beyond 75 characters | Cap the column near `65ch` |
| ALL-CAPS strings scattered through JSX | Casing baked into copy | Sentence case + `text-transform: uppercase` |
| Ellipsis with no way to see the rest | Truncation without an escape hatch | Tooltip, title attribute, or expand control |
| Layout mirrored wrong in Arabic/Hebrew | Physical margin/padding/text-align | Logical properties, `text-align: start` |
| Faint gray text failing audits | Contrast under `4.5:1` | Darken until AA passes (`3:1` allowed ≥ `24px`, or ≥ `18.66px` bold) |

## Checklist

- [ ] Font binaries are `woff2`
- [ ] `font-synthesis: none` present; nothing renders a fabricated bold or italic
- [ ] Weights and features go through `font-weight` / `font-variant-*`; raw tags reserved for custom axes and numbered sets
- [ ] Every `font-size` traces back to the scale
- [ ] Line-height unitless and graded by size: `1.05`–`1.1` only for 48px+ display, `1.15`–`1.2` for page titles, `1.5`–`1.6` for body
- [ ] Header gaps graded by relationship (label close to heading, wider gap before content), never equal
- [ ] Tracking: slightly negative on display sizes, slightly positive on small uppercase, absent on body
- [ ] Reading columns capped near `65ch` (45–75 characters)
- [ ] `text-wrap: balance` on headings, `pretty` on short descriptive blocks
- [ ] Live or changing numbers use `tabular-nums`
- [ ] Every truncation offers a route to the full string
- [ ] Source strings keep human casing; any shouting is done by CSS
- [ ] Underlines thickened to about `1.5px` (`0.09em`), offset `0.2em`, skip-ink on, muted color that darkens on hover
- [ ] Inputs at `16px` or larger wherever the pointer is coarse (never a width breakpoint); no `maximum-scale=1`
- [ ] Sizes at or above the floors; contrast meets `4.5:1` / `3:1`
- [ ] Smoothing declared once at the root
- [ ] Logical properties plus `lang`/`dir` wherever direction can vary
- [ ] Any `::selection` override stays readable

---

<!-- Companion reference: font-capabilities.md -->

# Font capabilities: variable axes and OpenType

Modern font files do far more than draw one set of letters. This file covers what's inside them and the CSS that unlocks it.

## One file, many styles

A **static** font binds a single weight and style to a single file — a family sold as Light, Regular, Semibold and Bold means four separate binaries. A **variable** font packs a continuous design space into one file, so any intermediate value is real: `font-weight: 473` renders an actual 473, not a rounding to the nearest file.

Neither wins by default. A project using exactly one or two weights often ships fewer bytes with static files. A project that spans many weights, an optical-size axis or bespoke axes almost always comes out ahead with a variable file.

## Axes

Each axis of variation carries a four-letter tag. Five tags are registered standards; everything else is up to the type designer, and a given font exposes only the axes it was built with.

| Tag | Axis | What it varies |
| --- | --- | --- |
| `wght` | Weight | Stroke heaviness, the territory of `font-weight` |
| `wdth` | Width | How condensed or extended the glyphs are |
| `opsz` | Optical size | Contrast, spacing and detail retuned per display size |
| `slnt` | Slant | Oblique angle |
| `ital` | Italic | Toggles true italic forms |
| custom | — | Anything the designer invents, in uppercase tags |

Fraunces is a good tour: alongside `wght` and `opsz` it exposes `SOFT` (rounds the corners) and `WONK` (swaps in deliberately irregular alternates). A leaner file like Manrope's variable build exposes `wght` alone.

Optical sizing is older than variable fonts. Plenty of families still deliver it as separate cuts — see the Freight example in [typefaces-and-formats.md](typefaces-and-formats.md) — and a variable font with `opsz` handles it automatically when `font-optical-sizing: auto` is on.

## The property beats the raw tag

Whenever CSS offers a dedicated property, it must win over `font-variation-settings`. The property degrades correctly — `font-weight: 620` still bolds a fallback font — whereas a raw `"wght"` tag addressed at a font that never loaded does exactly nothing. Keep the low-level syntax for custom axes only:

```css
/* Right: registered axes go through their properties */
.masthead {
  font-weight: 620;
  font-optical-sizing: auto;
}

/* Right: a custom axis has no property, so the tag is the only door */
.pull-quote {
  font-variation-settings: "SOFT" 80;
}

/* Wrong: fallback fonts ignore this entirely */
.masthead {
  font-variation-settings: "wght" 620;
}
```

## Never let the browser improvise

Request an unloaded weight or style and the browser will manufacture one — mechanically thickened strokes for fake bold, sheared glyphs for fake italic. Useful as a last resort, terrible as a silent default. Turn it off so a missing file announces itself:

```css
html {
  font-synthesis: none;
}
```

## OpenType features

OpenType — the format underneath virtually every production font — lets a designer bundle optional behaviors called features. Unlike axes, features behave identically in static and variable fonts. As always, a font offers only what its designer put in. Frequently useful tags:

- `tnum` — tabular figures; every digit occupies the same width
- `lnum` / `onum` — lining versus old-style (lowercase-like) figures
- `zero` — slashed zero, so `0` can't impersonate `O`
- `frac` — proper diagonal fractions from sequences like 1/2
- `liga` — standard ligatures, merging pairs such as fi
- `ss01`–`ss20` — stylistic sets, numbered grab-bags of alternate glyphs
- `cv01`–`cv99` — character variants, per-glyph alternates

The property-over-tag rule applies here too: `font-variant-*` properties first, `font-feature-settings` only for tags without one.

```css
/* Right: dedicated properties exist for these */
.countdown {
  font-variant-numeric: tabular-nums;
}

.serial {
  font-variant-numeric: slashed-zero;
}

/* Right: numbered sets have no property */
.wordmark {
  font-feature-settings: "ss02" 1;
}
```

Tabular figures deserve special emphasis: any value that updates in place — timers, live prices, counters — will shove its neighbors around on every change unless digits share one width.

## Small caps, superiors, inferiors

- **Small caps** are purpose-drawn capital forms at lowercase scale — request the real ones with `font-variant-caps: small-caps` rather than shrinking uppercase text.
- **Superior figures** ride above the line (the ² in m²); **inferior figures** hang below (the ₂ in CO₂). `font-variant-position: super` / `sub` selects genuine glyphs instead of scaled-and-shifted imposters.

Both silently require the glyphs to exist in the font; verify before relying on them.

## Reading the numbered slots

Stylistic sets and character variants are numbered precisely because their contents are arbitrary: `ss01` in one family restyles the digits, in another it flattens terminals, in a third it does something else again. The number is a slot, not a meaning. Always consult the foundry's specimen or feature documentation before enabling one, and leave a comment saying what the slot does in this particular font — the next reader cannot guess.

---

<!-- Companion reference: line-behavior.md -->

# Line behavior

How lines get their length, where they break, how they end when space runs out, and which characters belong in them.

## Measure

The measure is the character count per line, and it has a comfort zone: roughly 45–75 characters for sustained reading, with the mid-60s as the classic target. Beyond it, the eye struggles to track back and find the next line's start; far below it, reading turns choppy.

The direct way to state it is `max-width: 65ch` — the `ch` unit equals the width of the font's `0`, so it counts characters natively. Tailwind bakes the same number into `max-w-prose` (defined as `65ch`). A rem-based cap can land in the same zone; the unit is unimportant so long as a cap exists, and it should be rechecked whenever the body size or family changes, since the same width holds a different character count in a different font.

## Wrap modes

CSS now offers per-role control over how lines break:

- `text-wrap: balance` — equalizes line lengths across the block. Made for headings; a two-line headline splitting 80/20 looks accidental, balanced it looks set.
- `text-wrap: pretty` — spends a little layout budget to avoid ugly breaks, most visibly the single orphaned word on a final line. Right for standfirsts, card blurbs, empty-state copy.

Together — balance on the heading, pretty on the supporting text — they cover the hero-section problem completely. Body paragraphs get `pretty` at most and never `balance`: browsers cap `balance` at a small line count and bail beyond it, and a fully evened-out paragraph trades away width that reading actually uses.

## Overflow protection

Two failure modes, two pins:

- A long unbroken token — a URL, a hash, a compound German noun — will escape its container unless `overflow-wrap: break-word` grants permission to split it.
- A short label that wraps mid-phrase — a badge reading "In<br>progress" — looks broken. `white-space: nowrap` forbids the wrap; combine with truncation if space is genuinely tight.

For justified or very narrow columns, `hyphens: auto` lets the browser break words at dictionary-correct points — it needs a correct `lang` attribute to know which dictionary.

## Alignment

Left-aligned (`text-align: start`) is the default for a reason: the ragged right edge gives the eye a landmark. Justification stretches word spaces until both edges are flush; without hyphenation it opens rivers of white space, and it belongs — if anywhere — in print-like editorial layouts, not in interfaces. Centering works for short display text and fails for anything that wraps more than twice.

## Cutting text off

- **One line:** the trio of `white-space: nowrap`, `overflow: hidden` and `text-overflow: ellipsis` (Tailwind wraps all three in `truncate`).
- **Several lines:** `display: -webkit-box`, `-webkit-box-orient: vertical`, `-webkit-line-clamp` with the line count, and `overflow: hidden`, ellipsis included (Tailwind's `line-clamp-N` emits exactly this). The unprefixed `line-clamp` property isn't dependable yet.

Truncation deletes information from view. That's acceptable only when the reader has another route to the whole string — a tooltip, a `title` attribute, an expandable row, a detail page. A clipped ID with no way to read the rest is a data-loss bug wearing CSS.

## Casing

`text-transform` restyles case at render time while the source string stays untouched. So: store copy the way a human would type it, and let the stylesheet decide whether a nav label renders as "Settings" or "SETTINGS". The payoff comes at every redesign, when casing changes in one declaration instead of across every string literal. This also keeps screen readers and translation tooling working with natural text.

## The right characters

Keyboards offer approximations; typography wants the real marks:

- Quotes in prose curl: “ ” and ‘ ’. Straight quotes stay in code, where they're syntax.
- A numeric or date span takes an en dash, no spaces: `Mon–Fri`, `1998–2004`. The hyphen is for hyphenation.
- An interrupting thought takes an em dash — like this — not a pair of hyphens.
- One ellipsis character `…` replaces three periods; it spaces and wraps as a unit.
- `&nbsp;` welds a value to its unit (`42&nbsp;GB`) or a name to its initial, so no line break can divorce them.
- `&shy;` (soft hyphen) marks the permitted break points inside a long word; invisible until the break is needed.

## Language and direction

- Declare `lang` on the document (and on any inline language switch). Quote style, hyphenation dictionaries and speech synthesis all key off it.
- Right-to-left content needs `dir="rtl"` — and layout code that survives the flip.
- The survival mechanism is logical properties: every physical direction has a flow-relative twin, and the twin is always the better choice.

```css
/* Flow-relative: mirrors itself under dir="rtl" */
.timeline-item {
  padding-inline-start: 12px;
  text-align: start;
}

/* Physical: visually wrong the moment direction flips */
.timeline-item {
  padding-left: 12px;
  text-align: left;
}
```

Apply the same substitution to margins, borders, positioning offsets — anything with a left or right in its name has an `inline-start`/`inline-end` form that should replace it.

---

<!-- Companion reference: polish-and-accessibility.md -->

# Polish and accessibility

The last few percent — links, selection, carets, ornament — and the hard floors underneath all of it.

## Underlines

Left alone, the browser invents an underline: its distance and weight are guesses, and the guesses frequently collide with descenders or come out thread-thin. Deferring to the font's metrics (`from-font`) fixes the position, but most fonts still draw a 1px hairline that looks weak beside body text. Set the line by hand instead, a little heavier than the font asks for, and size the parts in `em` so they scale with the text:

```css
.prose a {
  text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
  text-decoration-thickness: 0.09em; /* about 1.5px at body sizes */
  text-underline-offset: 0.2em;
  text-decoration-skip-ink: auto;
  transition: text-decoration-color 150ms ease;
}

.prose a:hover {
  text-decoration-color: currentColor;
}
```

A thicker line needs the larger offset, or it crowds the baseline. The muted color keeps a 1.5px line from shouting; the hover makes it solid. `text-decoration-skip-ink: auto` breaks the line around descending strokes instead of striking through them.

The style needn't be a solid line. `text-decoration-style` offers dotted, dashed and wavy variants, and dotted has a settled meaning in interfaces — "there's more here": abbreviations, glossary terms, anything with a tooltip attached.

```css
abbr[title] {
  text-decoration: underline dotted;
}
```

One hard constraint on animation: of a native underline's parts, only the color transitions reliably. A link underline that grows, slides or thickens on hover must be its own element (border, pseudo-element, or background gradient) that you animate freely.

## Selection and highlights

- `::selection` restyles highlighted text — an easy, quiet brand touch. Whatever background/foreground pair you choose has to remain comfortably readable; a decorative selection nobody can read is worse than the default.
- `user-select: none` belongs on button labels and control chrome, where a blue smear of selection reads as malfunction. Audit what select-all actually grabs on the page — it should collect content, not interface.
- Desktop app shells (Electron, Tauri) are the one place to invert the default: selection off globally, re-enabled only on genuinely copyable content. On the web, PWAs included, never put `user-select: none` on `body`.
- `::target-text` styles the passage a text-fragment link (`#:~:text=`) jumps to.
- The CSS Custom Highlight API paints arbitrary ranges — search hits, collaborative cursors — without wrapping them in elements.

## Placeholders and carets

- `::placeholder` restyles the ghost text in empty inputs. Keep it visibly lighter than entered text, but not so faint it fails contrast for the people who need it most.
- `caret-color` tints the insertion bar to match the brand. That single property is effectively the whole API: replacing the caret outright means rebuilding text editing, which is almost never a good trade.

## Mobile input zoom

Mobile Safari treats sub-`16px` input text as unreadable-while-typing and responds by zooming the entire page when the field gains focus. The fix is to give inputs `16px` and shrink them, if desired, only where the primary pointer is fine. A width breakpoint is the wrong gate: an iPad is wide and still zooms.

```tsx
// 16px unless the primary pointer is fine (Tailwind v4.1+); plain CSS: 16px under @media (pointer: coarse)
<input type="search" className="text-base pointer-fine:text-sm" />
```

The tempting shortcut — `maximum-scale=1` in the viewport meta — is a trap: Safari itself ignores the cap for pinch gestures, while Chrome on Android and others enforce it and thereby strip users of zoom, violating WCAG 1.4.4 (Resize Text). The responsive font size costs nothing and harms no one.

## Font smoothing

macOS renders type noticeably heavier than the same font on other platforms. Opting into antialiased/grayscale rendering brings it back toward the intended weight. Declare it once at the root — both vendor properties together, which is precisely what Tailwind's `antialiased` utility emits:

```css
body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

Once, globally, at the layout root — not re-declared per component.

## Ornamental text

- `::first-letter` — the classic drop-cap hook; support is universal.
- `initial-letter` — sizes the drop cap in line units; still missing from Firefox, so treat as enhancement.
- `::first-line` — styles exactly the first rendered line, reflowing as the container resizes.
- `background-clip: text` — masks a gradient or image to the glyph shapes (pair with transparent text color).
- `-webkit-text-stroke` — outlines glyph contours; despite the prefix it works in all modern engines.
- `text-shadow` — a shadow that follows letterforms rather than the box.

A known artifact: stroked text sometimes shows seams *inside* the letters. Those seams are overlapping contours in the font itself — variable fonts commonly leave shape intersections unmerged — and no CSS will remove them; a static instance of the font will.

## The floors

Everything above is negotiable styling; these are not. And remember that readers change text: zoom, enlarged default font size, forced line spacing. A layout that only works at one size is already broken.

**Size floors.** Body text belongs at `16px` — that's the browser default, chosen because it's a good reading size, not an arbitrary tradition. Secondary UI text may step down: `14px` for controls and menus (with the mobile-input exception above), `13px` for captions and metadata, and below `12px` lies territory that needs an unusually good excuse.

**Contrast floors (WCAG AA).** Regular-size text must hit `4.5:1` against its background. Large text — `24px` and up, or bold from `18.66px` (14pt) — may relax to `3:1`, because bigger and heavier strokes stay legible with less contrast. Check both themes if the product has them; gray-on-gray failures love dark mode.

---

<!-- Companion reference: scale-and-rhythm.md -->

# Scale and rhythm

Size, leading and tracking carry more of typography's quality than any decorative flourish. Get these three right and most text problems never appear.

## Units for text

- `rem` — relative to the root font size; the default choice for font sizes because it honors the reader's browser settings.
- `em` — relative to the current element's font size; handy for things that should ride along with the text, like icon sizing or underline offsets.
- `%` on `font-size` — behaves like `em`, relative to the parent.
- `px` — frozen; ignores user font-size preferences. Acceptable for hairlines and borders, suspicious on text.

## Build a scale, then obey it

A type scale is a short, closed list of sizes that the whole product draws from. Its value is the constraint: when every size must come from the list, the vocabulary stays consistent, and the alternative — ad-hoc values sprinkled per component — reliably rots as the codebase grows.

Seed it with a ratio (around 1.2 on a 16px root), then round to whole pixels and keep only the steps in use. A compact docs scale:

```css
:root {
  --step--1: 0.75rem;  /* 12 */
  --step-0: 1rem;      /* 16 */
  --step-1: 1.125rem;  /* 18 */
  --step-2: 1.5rem;    /* 24 */
  --step-3: 2rem;      /* 32 */
}
```

The ratio is a starting point, not output: round each step to a whole pixel, keep only the steps the page uses, and check them on the real copy. Hierarchy still depends on which size, weight and family each role receives — a lede should support its title, not become a second headline.

Ready-made scales are equally legitimate — Tailwind's `text-xs` through `text-9xl` pairs every size with a tuned default line-height and needs no setup.

### Name steps by role on teams

`text-lg` describes a size; nothing stops a teammate from using it anywhere. `text-card-title` or `text-caption` describes a job, and the name polices its own usage. On a solo project, size-based names plus written conventions are fine; the moment several people commit, role-based names pay for themselves.

## Leading (line-height)

Four anchors:

- **Body copy:** `1.5`–`1.6`. Reading rhythm needs air between lines.
- **Ledes and 20–24px subheads:** `1.35`–`1.5`.
- **Page titles, 28–40px:** `1.15`–`1.2`. Long-descender faces want the upper end.
- **True display, 48px and up:** `1.05`–`1.1`. Large sizes carry their own optical spacing; default leading leaves them gappy.

State it unitless. `line-height: 1.5` recomputes when the font size changes; `line-height: 24px` is a time bomb that detonates on the first size tweak or user zoom. Tailwind's `leading-snug` / `leading-normal` / `leading-relaxed` express the same idea and rarely need overrides.

## Tracking and kerning

These are different mechanisms and only one of them is yours to set routinely:

- **Kerning** is the font's built-in adjustment for specific awkward pairs — the classic gaps in "To" or "Wa". Browsers apply it automatically from the font's tables. `font-kerning: none` exists, but disabling kerning is a deliberate, unusual act.
- **Tracking** (`letter-spacing`) adds uniform space between all letters, and the right amount depends on size and case:
  - Sans headings: negative, growing with size — about `-0.01em` at 24px, `-0.02em` at 32px, `-0.03em` from 48px. Serifs need less; judge the rendered words.
  - Small uppercase labels: slightly positive — capitals need daylight to stay distinguishable at caption sizes. Set them at `11`–`12px`, below the smallest sentence-case text nearby; at the same size as UI text, caps plus tracking read a size or two larger.
  - Body text: zero. Reading sizes are fit for reading already.

```css
.hero-title {
  font-size: var(--step-3);
  letter-spacing: -0.02em;
}

.eyebrow {
  font-size: var(--step--1);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
```

Track in `em` so the adjustment scales with the text it belongs to.

## Space between text roles

Tight heading leading removes air, so put it back as margin, sized by relationship rather than evenly. A label belongs to its heading (about `8px`), a heading introduces its lede (about `16px`), and the intro ends before the content begins (`24px` or more). Equal gaps fuse the header into one block; graded gaps let the eye read it as a unit, then move on.

## Cropping built-in space with text-box

Every font reserves headroom above the cap height and legroom below the baseline. That reserve is why a label never sits dead-center in its button and why a heading's visual top doesn't touch its container. The `text-box` property crops it, taking an edge selector — `trim-both`, `trim-start`, `trim-end` — plus where each trimmed edge should land:

- `cap` — the cap height, for a tight top edge
- `alphabetic` — the baseline, for a tight bottom edge
- `text` — the font's own text edges, preserving descender room

```css
/* Center the label optically, not just geometrically */
.tag {
  text-box: trim-both cap alphabetic;
}

/* Pull a section title flush against the block above it */
.section-title {
  text-box: trim-start cap;
}

/* Snug bottom edge only */
.stat-label {
  text-box: trim-end alphabetic;
}
```

Support hasn't reached everywhere yet, so ship it as progressive enhancement: layouts must remain acceptable where the trim never happens.

---

<!-- Companion reference: tailwind-map.md -->

# Tailwind map

Every CSS declaration this skill mentions, translated into Tailwind (v4) so fixes can be written in whichever idiom the project uses. Where Tailwind ships no named utility, the bracketed arbitrary form is given — it compiles like any other utility.

## Family, weight, rendering

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Italic style | `font-style: italic` | `italic` |
| Monospace stack | `font-family: monospace` | `font-mono` |
| Sans stack | `font-family: sans-serif` | `font-sans` |
| Serif stack | `font-family: serif` | `font-serif` |
| Size step from the scale | `font-size: …` | `text-*` |
| Weight (any of 1–1000) | `font-weight: …` | `font-*` |
| Block fake bold/italic | `font-synthesis: none` | `[font-synthesis:none]` |
| macOS rendering weight | `-webkit-font-smoothing` with `-moz-osx-font-smoothing` | `antialiased` |

## Variable-font and OpenType controls

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Custom axis value | `font-variation-settings: "SOFT" 80` | `[font-variation-settings:"SOFT"_80]` |
| Size-aware detailing | `font-optical-sizing: auto` | `[font-optical-sizing:auto]` |
| Equal-width digits | `font-variant-numeric: tabular-nums` | `tabular-nums` |
| Distinguish 0 from O | `font-variant-numeric: slashed-zero` | `slashed-zero` |
| Genuine small caps | `font-variant-caps: small-caps` | `[font-variant-caps:small-caps]` |
| Genuine super/subscript glyphs | `font-variant-position: super` | `[font-variant-position:super]` |
| Numbered feature slot | `font-feature-settings: "ss02" 1` | `[font-feature-settings:"ss02"]` |
| Ligature control | `font-variant-ligatures: none` | `[font-variant-ligatures:none]` |

## Rhythm and fit

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Leading | `line-height: …` | `leading-*` |
| Tracking | `letter-spacing: …` | `tracking-*` |
| Disable pair kerning | `font-kerning: none` | `[font-kerning:none]` |
| Reading-column cap | `max-width: 65ch` | `max-w-prose` or `max-w-[65ch]` |
| Crop leading above/below | `text-box: trim-both cap alphabetic` | `[text-box:trim-both_cap_alphabetic]` |
| Line start/end alignment | `text-align: …` | `text-start` / `text-center` |

## Breaking, overflow, casing

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Even multi-line headings | `text-wrap: balance` | `text-balance` |
| No stranded final word | `text-wrap: pretty` | `text-pretty` |
| Forbid wrapping | `white-space: nowrap` | `whitespace-nowrap` |
| Allow long tokens to split | `overflow-wrap: break-word` | `break-words` |
| Dictionary hyphenation | `hyphens: auto` | `hyphens-auto` |
| One-line ellipsis | `text-overflow: ellipsis` (plus hidden overflow, nowrap) | `truncate` |
| N-line clamp | `-webkit-line-clamp: 3` (plus `display: -webkit-box`, `-webkit-box-orient: vertical`, hidden overflow) | `line-clamp-3` |
| Render-time casing | `text-transform: uppercase` | `uppercase` / `capitalize` |

## Links and decoration

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Underline on | `text-decoration-line: underline` | `underline` |
| Underline tint | `text-decoration-color: …` | `decoration-*` |
| Underline weight | `text-decoration-thickness: 0.09em` | `decoration-[0.09em]` (or `decoration-1` / `decoration-2`) |
| Weight from the font's metrics | `text-decoration-thickness: from-font` | `decoration-from-font` |
| Position from the font's metrics | `text-underline-position: from-font` | `[text-underline-position:from-font]` |
| Distance below baseline | `text-underline-offset: 0.2em` | `underline-offset-[0.2em]` |
| Dotted/dashed/wavy line | `text-decoration-style: …` | `decoration-dotted` / `decoration-wavy` |
| Break line around descenders | `text-decoration-skip-ink: auto` | `[text-decoration-skip-ink:auto]` |

## Interaction and ornament

| Goal | CSS | Tailwind |
| --- | --- | --- |
| Insertion-bar color | `caret-color: …` | `caret-*` |
| Non-selectable text | `user-select: none` | `select-none` |
| Gradient-filled letters | `background-clip: text` | `bg-clip-text` |
| Outlined letters | `-webkit-text-stroke: 1px currentColor` | `[-webkit-text-stroke:1px_currentColor]` |
| Letterform shadow | `text-shadow: …` | `text-shadow-*` |
| Drop-cap sizing | `initial-letter: 3` | `[initial-letter:3]` |

---

<!-- Companion reference: typefaces-and-formats.md -->

# Typefaces and formats

Which family to reach for, which file to serve, and why two fonts set at identical sizes rarely look identical.

## File formats

Serve `woff2` on the web, full stop. It wraps the font in Brotli compression and enjoys support in every current browser. The older `woff` format compresses less efficiently and matters only if a project genuinely must reach very old browsers. `ttf` and `otf` are the raw desktop containers — no web-oriented compression, noticeably heavier over the wire — so finding one in a `public/fonts` directory is a bug to fix, not a preference to respect.

## The five broad families

Category communicates before any individual font does:

- **Sans-serif** — uniform, unadorned strokes that hold up at small sizes. The default for product interfaces; think Helvetica, Roboto, or Public Sans.
- **Serif** — small finishing strokes give each line a rail for the eye to run along. At home in essays, editorial pages, anything read at length.
- **Monospace** — one fixed advance width for every glyph, so vertical columns align. Code, diffs, tabular IDs.
- **Display** — drawn to be seen big: posters, heroes, mastheads. Often too spindly or too quirky for paragraph duty.
- **Script** — imitates handwriting. A garnish for rare decorative moments, never a workhorse.

CSS's generic keywords cover these loosely; `cursive` maps to script faces and `fantasy` to decorative ones.

## Optical cuts: Text vs Display

A family whose name contains "Display" is not automatically a display face — many families ship multiple optical cuts of the same design. Freight, for instance, comes as Freight Text, Freight Display and Freight Big: the Text cut has sturdier strokes and a looser fit that survive paragraph sizes, while Big carries hairline contrast that only resolves at poster scale. Match the cut to the size you're actually setting, not to the vibe of its name.

## How many, and how to pair

- One face is a fine answer. Two covers nearly every product. Past three, hierarchy dissolves into noise. Marketing pages get more latitude than application UI.
- Weights and sizes obey the same economy: each exists to mark hierarchy, and stacking too many of them erases the very distinctions they were meant to draw.
- Pair for the register first. Product UI and docs usually run one sans for headings and text, with a mono as the second face for code; size and weight carry the hierarchy. A separate display face earns its place only when the register calls for that voice, and its cut and weight still have to let it lead at the size it's set. Two nearly interchangeable grotesques read as an oversight anywhere.
- After pairing, compare the faces at their assigned sizes, not their nominal pixel values. A small-x-height display face can read barely larger than a large-x-height text face; retune until the heading clearly wins.

## Scope: a fix is not a redesign

No typography fix requires a new typeface. Smoothing, wrap modes, tabular figures, underline tuning — all of it operates inside whatever family the project already uses. Only swap or add a face when the task explicitly asks for one, and never pull in a commercial font to tick a review box.

When a face change *is* the task, two honest options:

```css
/* Native feel: hand rendering to the operating system */
body {
  font-family: system-ui, sans-serif;
}

/* Licensed brand face, backed by fallbacks with similar proportions */
body {
  font-family: "Graphik", "Helvetica Neue", Arial, sans-serif;
}
```

A branded face is a business decision as much as a visual one; whatever is chosen, the stack behind it must degrade gracefully.

## Why equal sizes look unequal

`font-size` sets the height of the em box, not of any visible letter. Within that box, every design makes its own choices: the **x-height** (how tall a lowercase x stands), the **cap height** (how tall the capitals stand), where the **baseline** sits, and how far **ascenders** reach above the x-height and **descenders** hang below the baseline. A face with a generous x-height fills more of its box and simply reads bigger than a small-x-height face at the same declared size — which is why swapping families often means re-tuning sizes, and why fallback fonts can jolt the layout when they render first.
