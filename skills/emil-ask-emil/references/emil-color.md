# Color

An `oklch()` value reads like a measurement, not a recipe. Lightness tells you how bright the color actually looks, chroma tells you how vivid it is, hue tells you where it sits on the wheel — and none of the three lies to you the way HSL's channels do. That honesty is the whole pitch: once the numbers track perception, palette math, contrast repair, and dark mode all become arithmetic instead of eyeballing. Default to oklch for anything new.

## Before touching any code

**Work inside the project's existing styling system.** Look at how colors are already declared — plain CSS custom properties, a Tailwind `@theme` block, CSS-in-JS theme objects, generated design tokens — and write your change in that same mechanism. A color fix is never a reason to bolt on a parallel theming layer.

## How to read a value

```css
color: oklch(0.586 0.222 17.585);          /* a saturated crimson */
color: oklch(0.398 0.066 227.392 / 0.9);   /* deep slate-cyan at 90% opacity */
```

The channels, in order:

- **L** runs 0 (black) to 1 (white) and is perceptually even — 0.5 genuinely looks mid-toned regardless of hue.
- **C** starts at 0 (pure gray) and tops out around 0.4 in extreme cases; how high it can actually go depends on both L and H, because the displayable gamut is lumpy.
- **H** is an angle, 0–360°. Rough landmarks: ~20 red, ~90 yellow, ~145 green, ~195 cyan, ~260 blue, ~330 pink.
- Opacity, when needed, goes after a slash — never as a fourth comma-separated argument.

Three decimals per channel is plenty of precision; trim trailing zeros and write `-0` as plain `0`. Support is a non-issue: every evergreen browser has shipped it since 2023 (it is Baseline), covering upward of 96% of users.

## Operating principles

**Everything new is oklch.** When editing code that already uses hex/`rgb()`/`hsl()`, swap the values and nothing else — structure, keywords like `currentColor` or `transparent`, and hex-expecting third-party config all stay put. Details in [converting-colors.md](converting-colors.md).

**L answers "light or dark."** A surface with L above 0.6 reads as light and wants dark text on it; at or below 0.6, reach for light text. No luminance formula needed for the first pass.

**Contrast lives in the L gap.** Chroma and hue barely move contrast; the distance in L between a foreground and the background it renders on is what counts. To repair a failing pair, move L and keep H; C stays too, unless the new L can't hold it, in which case clamp it to the ceiling. Verify with APCA (|Lc| 75 minimum for body and 14–16px UI text, 90 preferred; 60 for content text at 24px regular or 16px bold and up) or with WCAG 2 ratios (4.5:1 AA, 7:1 AAA) when compliance language is in play. One deliberate exception: brand-colored short labels on dark are held to WCAG with margin, not Lc 60. Full guidance in [contrast.md](contrast.md).

**One hue per ramp.** Every step of a tonal scale keeps the identical H. If converting an old scale to oklch reveals more than about 10° of hue spread between its ends, the ramp drifts visibly — rebuild it. How in [building-scales.md](building-scales.md).

**Vividness is relative, not absolute.** Each hue has its own chroma ceiling at a given lightness, so two hues sharing one absolute C won't look equally saturated. For sibling colors, hold L constant and give each hue the same *fraction* of its own ceiling.

**Check the gamut before shipping high chroma.** Plenty of syntactically valid oklch values can't be shown on an sRGB screen. Clamp C (holding L and H) until the color fits, and serve P3-only chroma behind a `@media (color-gamut: p3)` gate on top of an sRGB base value. Patterns in [gamut-p3-tailwind.md](gamut-p3-tailwind.md).

**Dark mode keeps the hue, not the steps.** Neutrals mirror: the near-white surface token becomes near-black, 200 ↔ 800, and the even L steps keep everything balanced. Accents don't. Mirrored brand text lands on the light end's low chroma and turns pastel, and a mirrored tint is a dark slab barely off the surface. Re-pick each accent role for the dark surface on the same H: text at the lowest L that clears about 6:1, keeping the brand's chroma as far as the ceiling allows, tints about 0.07 L above the surface, the solid button nudged up so it doesn't sink. Table and worked example in [building-scales.md](building-scales.md).

**Muted text on color adds light instead of fading.** Lowering a text's opacity mixes its color with whatever is behind it. On a colored or image background, the mix slides toward gray and the text looks muddy. Give the text a solid, dimmer color with `mix-blend-mode: plus-lighter` instead. Each pixel then becomes the background plus the text color, so the text reads as a brighter version of the surface's own hue, the way light would. Dim it by lowering the text color's L, not by adding alpha. It only works one way: plus-lighter can lighten a surface but never darken it, so dark text on a light ground still needs a real color. Blending only sees the backdrop inside the nearest isolated group, so an ancestor between the text and the colored surface with `opacity` below 1, a `transform`, a `filter` or `isolation: isolate` makes the text render as its plain color. The color you see depends on the surface, so check contrast on the composited result.

```css
.label {
  color: oklch(0.45 0 0);          /* how much light gets added */
  mix-blend-mode: plus-lighter;
}
```

**Tailwind v4 speaks oklch natively.** Its stock palette is authored in oklch, so custom `@theme` scales should be too — no hex tokens. The `/50`-style opacity suffix composes with oklch out of the box.

## Numbers worth memorizing

- Light-vs-dark surface cutoff: **L 0.6**
- Against a near-white ground (L ≥ 0.95), body text needs **L ≤ 0.45**; against a very dark ground (L ≤ 0.25), neutral body text wants **L ≥ 0.85** and brand-colored labels clear about 6:1 around **L 0.66–0.72** — heuristics, confirm with a real check
- Visible hue drift across a ramp: spread **> 10°**
- APCA (dark-on-light is positive Lc, light-on-dark negative; compare magnitudes): body and 14–16px UI text **|Lc| 75** minimum, **90** preferred; content text at 24px regular or 16px bold and up 60; large text 45; placeholder and non-text UI 30
- WCAG 2 body text: **4.5:1** (AA) and **7:1** (AAA); large text (≥24px regular, ≥18.66px bold) 3:1 and 4.5:1
- Contrast repairs move **L** — H stays, and C stays unless the gamut forces a clamp

## Failure modes to catch

- A fresh hex or `hsl()` literal landing in new code → express it as oklch.
- A scale whose light and dark ends resolve to different perceptual hues → rebuild on a fixed H.
- Low-contrast text "fixed" by pumping saturation → does nothing; widen the L gap instead.
- One C value copied verbatim between hues ("all our 500s use 0.19") → uneven vividness; use per-hue percentages of the ceiling.
- Chroma beyond the sRGB ceiling with no fallback → clips unpredictably; clamp, then layer P3 via media query.
- A dark theme assembled from colors picked by eye → mirror the neutrals; derive each accent per role on the brand's H.
- Dark-mode brand text or tint taken from the mirror step (600 → 300, 50 → 950) → pastel text, muddy chip; re-pick it by role.
- Brand text on dark at 8–10:1 when 6:1 would do → it paid for contrast beyond the role's target with the brand's chroma; lower L, raise C.
- Dark-mode chip tints made of the brand at low opacity → they lose most of their chroma and read gray; use a solid low-L value on the hue.
- Secondary text on a colored or image surface dimmed with `opacity` or `text-white/60` → it turns muddy gray; use a solid color with `mix-blend-mode: plus-lighter`.
- Hex values inside a Tailwind v4 `@theme` block → convert them.
- `oklch(0.5, 0.1, 200, 0.5)` comma-style alpha → invalid; alpha goes after `/`.

## Reporting changes

When a task ends with modified colors, walk through them grouped by file: quote each declaration's previous value beside its replacement and add a short clause naming the rule it violated (drifting hue, insufficient L gap, out-of-gamut chroma, …). Cover every declaration you touched, not just highlights — the reader should be able to audit the work line by line without re-deriving it.

## Going deeper

- [converting-colors.md](converting-colors.md) — mechanical hex/rgb/hsl → oklch migration, what to skip, whole-file passes
- [building-scales.md](building-scales.md) — tonal ramps, step naming, multi-hue families, dark mode by role, why HSL ramps fail
- [contrast.md](contrast.md) — APCA and WCAG 2 in practice, repairing pairs via L, quick heuristics
- [gamut-p3-tailwind.md](gamut-p3-tailwind.md) — sRGB/P3 boundaries, clamping, progressive enhancement, Tailwind v4 theming

---

<!-- Companion reference: building-scales.md -->

# Building Tonal Scales & Palettes

## Step naming

Design systems label a hue's tonal steps numerically, lightest to darkest: 50, 100, 200 … 900, 950. The full eleven-step ramp is what Tailwind ships; leaner systems keep the shape but drop stops — a nine-step version omits 400 and 600, and a minimal five-step version keeps just 100/300/500/700/900. Whatever the count, 50 is always the near-white tint and 950 the near-black shade.

## Constructing a ramp

A good oklch ramp comes from three decisions, applied per step:

**1. Anchor the lightness endpoints, then space evenly.** Put step 50 around L 0.97 and step 950 around L 0.22, and interpolate linearly between them. Even L spacing is the point of using oklch — every adjacent pair of steps will look equally far apart. Don't run all the way to L 0 or L 1: at the poles chroma collapses to zero and the endpoints stop reading as members of the hue.

**2. Shape chroma as a curve, not a constant.** Real-world ramps are most vivid in the middle and gentle at both ends. Express each step's chroma as a fraction of that step's sRGB ceiling — e.g. ~30% at the extremes rising to ~85% around the 400–500 range — so the tints stay airy, the shades stay rich, and nothing leaves the gamut.

**3. Clamp against the gamut per step.** The ceiling `maxC(L, H)` differs at every lightness, so compute (or look up) it for each step before applying the fraction. A base color that is highly saturated will necessarily lose absolute chroma toward both ends of the ramp — that's the geometry of the gamut, not an error.

Hue stays fixed for all eleven steps.

Applied to a magenta-pink brand hue (H = 330):

```css
:root {
  --berry-50:  oklch(0.97 0.007 330);
  --berry-100: oklch(0.895 0.042 330);
  --berry-200: oklch(0.82 0.103 330);
  --berry-300: oklch(0.745 0.189 330);
  --berry-400: oklch(0.67 0.251 330);
  --berry-500: oklch(0.595 0.231 330);
  --berry-600: oklch(0.52 0.195 330);
  --berry-700: oklch(0.445 0.151 330);
  --berry-800: oklch(0.37 0.105 330);
  --berry-900: oklch(0.295 0.063 330);
  --berry-950: oklch(0.22 0.03 330);
}
```

Note the absolute chroma peaking near 400 rather than 500 — at this hue the sRGB gamut is widest around L 0.67, and the clamp reflects that.

## Families of hues

To make several hues feel like one system (the classic "brand + success + warning" trio), equalize two things across them:

- **The same L per step number** — every `-500` sits at the same lightness, so rows of the palette look equally bright.
- **The same fraction of each hue's own ceiling** — *not* the same absolute C. Ceilings differ wildly between hues, so a shared absolute value over-saturates the roomy hues and flattens the cramped ones.

```css
:root {
  /* all at L 0.65, each at 70% of its own sRGB ceiling */
  --teal-500:   oklch(0.65 0.08 185);   /* ceiling here ≈ 0.115 */
  --amber-500:  oklch(0.65 0.096 75);   /* ceiling here ≈ 0.137 */
  --violet-500: oklch(0.65 0.155 300);  /* ceiling here ≈ 0.221 */
}
```

Three different absolute chromas, one perceived intensity.

## Dark mode

Never hand-pick a second palette by eye. Keep the hue, and derive each dark-mode value from the role it plays and the surface it sits on.

**Neutrals mirror.** Surfaces, ink, borders, and muted text swap with their mirror steps — 50 ↔ 950, 200 ↔ 800, 300 ↔ 700. Because oklch lightness is close to perceptually even, a pair separated by ΔL reads about as distinct after the flip; still check each text pair.

```css
:root              { --surface: var(--gray-50);  --ink: var(--gray-950); }
[data-theme="dark"] { --surface: var(--gray-950); --ink: var(--gray-50); }
```

**Accents don't mirror.** Mapping brand text 600 → 300 and its tint 50 → 950 is the tempting shortcut, and it fails twice. The light end of a ramp is deliberately low in chroma so tints stay airy, so brand text pulled from there turns pastel. The dark end was tuned to be text in light mode, so as a tint background it sits barely lighter than the surface and reads as a dark stain. Re-pick each accent role on the same H instead:

| Role | Dark-mode value | Why |
| --- | --- | --- |
| Brand text: links, active tabs, chip labels | The lowest L that clears the contrast target with a little margin (about 6:1), at the brand's own C, capped at ~95% of the ceiling at that L | Every step of L above what contrast needs costs chroma at hues with a low ceiling (blue and violet lose about 0.03 C per 0.05 L) and buys nothing |
| Tint behind brand text (badge, selected row) | ~0.07 L above the surface, C around 0.09, or what the ceiling allows there (cyan and teal top out near 0.05) | It has to read as the hue, not as a dark blob. Its text can reuse the brand-text value if it still passes on the tint |
| Fills: meters, progress, dots | L ~0.6, the brand's C, capped by the ceiling | Non-text marks only need 3:1 against the surface, so they can stay deep and vivid |
| Solid button with a white label | The brand, with L moved until white clears 4.5:1 and the button separates from the surface. For most brands that's a nudge up of up to 0.05 L | The light-mode brand often sits under 3:1 against a dark surface, so the button sinks into it |

Capping at the brand's C matters for roomy hues: magenta's ceiling at L 0.72 is about 0.29, and filling it turns the brand neon.

Don't build dark-mode chip tints out of the brand at low opacity. Composited over a dark surface, 15% of a vivid indigo lands near C 0.05, a gray-violet, and its value shifts with whatever is behind it.

Worked through for the berry brand above (step 600, `oklch(0.52 0.195 330)`) on a dark surface at L 0.215:

```css
:root {
  --brand-text: var(--berry-600);        /* 6.1:1 on white */
  --brand-tint: var(--berry-50);
  --brand-tint-text: var(--berry-700);
  --brand-fill: var(--berry-600);
  --brand-button: var(--berry-600);
}

[data-theme="dark"] {
  --brand-text: oklch(0.72 0.195 330);      /* 6.4:1 on the surface */
  --brand-tint: oklch(0.29 0.09 330);
  --brand-tint-text: oklch(0.76 0.195 330); /* 6.3:1 on the tint */
  --brand-fill: oklch(0.62 0.195 330);
  --brand-button: oklch(0.57 0.195 330);    /* white on it 5.0:1; 3.5:1 against the surface */
}
```

The mirror of `--brand-tint`, berry-950, is the same lightness as the surface: the badge disappears. On a blue or violet brand the text goes wrong too. Indigo's mirrored 300 sits near `oklch(0.78 0.09 277)`, 8.6:1 when 6:1 would do, and too pale to read as the brand.

Brand-colored text on dark is also where APCA and WCAG 2 disagree most. APCA's Lc 60 lands around L 0.77, where blue and violet hues have only about 0.11 C left, so the brand goes pastel however carefully you pick it. Keep brand color to short labels (links, tabs, chips), hold those to WCAG AA with margin (about 6:1, roughly L 0.66–0.72 on a near-black surface), and set paragraphs in neutral ink, where APCA's body-text targets apply. This is a deliberate tradeoff, covered in [contrast.md](contrast.md).

## The case against HSL ramps

Two structural defects make HSL unusable for scale generation:

**The hue lies as lightness moves.** Take an HSL blue ramp at a fixed hue of 240: `hsl(240 65% 25%)` lands at oklch hue ≈ 272.6, `hsl(240 65% 55%)` at ≈ 274.3, but the pale `hsl(240 65% 88%)` tint lands at ≈ 285.2 — a ~13° slide toward violet that users see as the light steps "going purple." An oklch ramp pins H and the slide disappears.

**The lightness number is decorative.** `hsl(55 100% 50%)` (a yellow) and `hsl(255 100% 50%)` (a blue-violet) claim identical lightness; on screen one is nearly white-bright and the other is dark. Any ramp spacing computed from HSL's L channel inherits this distortion. OKLCH's L is the actual perceived brightness, so spacing computed from it is real.

## Auditing an inherited scale for drift

1. Convert every step of the existing scale to oklch.
2. Read off the H values and find the spread between the minimum and maximum.
3. Over ~10° of spread is visible drift: keep the scale's mid-tone hue, then regenerate the ramp with the procedure above.

---

<!-- Companion reference: contrast.md -->

# Contrast & Accessibility

## First, find the real pair

A contrast number only means something for a specific pairing: the text/icon/control color versus the surface it actually paints over — usually whatever ancestor supplies the nearest opaque background. Establish that pairing before measuring anything; checking a foreground against the wrong surface produces confidently wrong conclusions.

## The one-channel repair

Legacy workflows fix contrast by fiddling with all of R, G, and B (or worse, HSL saturation) until a checker turns green. In oklch the problem is one-dimensional: perceived contrast tracks the lightness gap between the pair, while chroma and hue contribute almost nothing. So the repair is always the same move — push the foreground's L away from the background's L, leaving H alone and C too, unless the new L can't hold it in gamut; then clamp C to the ceiling. The color keeps its identity.

```css
/* fails: lavender text nearly as light as its lavender card */
.card       { background: oklch(0.93 0.03 300); }
.card-label { color: oklch(0.72 0.14 300); }

/* passes: only L moved; the hue and vividness survive */
.card-label { color: oklch(0.42 0.14 300); }
```

Raising C to "make it pop" is the classic dead end — vividness is not contrast.

## Measuring with APCA

Prefer APCA (Accessible Perceptual Contrast Algorithm) for design decisions. It models perceived lightness difference — the same foundation oklch is built on — where WCAG 2's ratio formula misjudges many pairs in both directions.

APCA reports Lc, a signed score: dark-on-light pairs come out positive (black on white ≈ 106), light-on-dark negative (white on black ≈ −108). Judge the magnitude, ignoring sign. Working minimums, from APCA's published levels:

- Body text (paragraphs, columns) and 14–16px regular UI text: |Lc| ≥ 75, with 90 preferred
- Other content text at 24px regular or 16px bold and up (labels, short lines): |Lc| ≥ 60
- Large or heavy text (headlines, about 36px regular or 24px bold): |Lc| ≥ 45
- Placeholder and disabled text, and solid non-text essentials (icons, focus rings, borders): |Lc| ≥ 30

Treat these as floors rather than goals.

One deliberate exception: brand-colored short labels on dark (links, tabs, chip text). Lc 60 forces them to about L 0.77, where blues and violets have so little chroma left that the brand goes pastel. Hold those labels to WCAG AA with margin instead: about 6:1, which lands around Lc 45–50. WCAG 2 flatters light-on-dark pairs, so treat 6:1 as their floor, never 4.5:1. Paragraphs and neutral text keep the APCA floors above.

## Measuring with WCAG 2

When a contract, audit, or policy names WCAG 2.x, its luminance-ratio math is what you must satisfy, whatever APCA says:

- Body text: at least 4.5:1 for level AA; 7:1 for AAA
- Large text — 24px+ regular, or 18.66px+ (14pt) bold: 3:1 for AA; 4.5:1 for AAA. Everything smaller is body text
- UI components and meaningful graphics: 3:1

Know its limitation: the formula is blunt, flagging some perfectly readable pairs while passing some murky ones. For compliance work, satisfy both systems (short brand labels on dark aside, per the exception above); the union is rarely much stricter than APCA alone.

## Heuristics for fast triage

Estimating before computing:

- **Is the surface light or dark?** L above 0.6 → treat as light, pair with dark content; otherwise pair with light content.
- **Near-white surface (L ≥ 0.95):** body text wants L at or under 0.45.
- **Near-black surface (L ≤ 0.25):** neutral body text wants L at or over 0.85. Brand-colored labels clear about 6:1 around L 0.66–0.72, and stopping there keeps their chroma (see dark mode in [building-scales.md](building-scales.md)).

These get you within range in one guess. They don't replace running the actual APCA or WCAG calculation before shipping — borderline cases and mid-tone backgrounds (L between 0.3 and 0.6, where no foreground has much room) need real numbers.

---

<!-- Companion reference: converting-colors.md -->

# Converting Colors to OKLCH

Conversion is a value-for-value substitution. The declaration, the selector, the surrounding function — all of it stays exactly as written; only the color literal itself changes notation.

## What never gets converted

Rule these out before starting, so a mechanical pass doesn't break anything:

- **Keywords** — `currentColor`, `transparent`, `inherit`, `initial`, `unset`. These aren't colors to translate; they're behavior.
- **Gradient machinery** — inside a `linear-gradient()` or `conic-gradient()`, rewrite the stops but leave the function's shape and any interpolation hints (`in oklab`, `in srgb`, angle, positions) untouched.
- **Third-party configuration** — a charting library or manifest field that parses hex gets hex. Converting it breaks the consumer, not the color.

## What counts as input

Any of the legacy notations qualifies: hex in 3, 6, or 8 digits (`#c00`, `#e11d48`, `#e11d4880`), the `rgb()`/`rgba()` functions in either comma or space syntax, and `hsl()`/`hsla()` likewise.

## Worked examples

```css
/* before */
.alert-title { color: #e11d48; }
.hero        { background: #164e63; }
.callout     { border-color: #fef3c7; }

/* after */
.alert-title { color: oklch(0.586 0.222 17.585); }
.hero        { background: oklch(0.398 0.066 227.392); }
.callout     { border-color: oklch(0.962 0.058 95.617); }
```

Function notations follow the same substitution, with any alpha channel moving behind a slash:

```css
/* before */
.badge   { background: rgb(22, 163, 74); }
.divider { border-top: 1px solid rgba(255, 255, 255, 0.12); }
.link    { color: hsl(268, 60%, 45%); }

/* after */
.badge   { background: oklch(0.627 0.17 149.214); }
.divider { border-top: 1px solid oklch(1 0 0 / 0.12); }
.link    { color: oklch(0.468 0.202 299.662); }
```

When alpha is fully opaque, write the three-channel form — no `/ 1` suffix.

## Whole-file passes

Migrating a stylesheet end to end:

1. Sweep hex literals first (they're unambiguous to spot), then the `rgb()`/`rgba()` and `hsl()`/`hsla()` calls.
2. Inside gradients, touch only the stop colors.
3. Skip everything on the never-convert list above.
4. Keep the author's comments, indentation, and declaration order — the diff should show nothing but color values changing.
5. If a converted value participates in a contrast-critical pair, sanity-check the pair afterward; the conversion is exact, but the audit is cheap.

---

<!-- Companion reference: gamut-p3-tailwind.md -->

# Gamut, Display P3 & Tailwind v4

## The shape of the displayable

OKLCH describes more colors than any screen can show. Whether a given value is renderable depends on the target gamut: sRGB is the safe universal floor, while Display P3 — standard on modern phones, Macs, and better monitors — is a strict superset of sRGB, roughly a quarter larger, with its extra room concentrated in intense greens, reds, and pinks.

Within either gamut, the chroma ceiling swings dramatically with both hue and lightness. Some computed sRGB reference points:

- At mid lightness (L 0.5), violet-purples around H 285 enjoy the most headroom (C up to ≈ 0.29), reds around H 25 manage ≈ 0.20, and cyans near H 195 are pinned under ≈ 0.09 — a 3× spread between the roomiest and tightest hues.
- The roomy region migrates as lightness changes: by L 0.7 the peak sits in the pinks (H ≈ 330, C ≈ 0.31), and by L 0.9 it has moved to spring greens (H ≈ 130, C ≈ 0.24).
- Cyan is cramped at every lightness — plan for muted teals in sRGB.

## When a value doesn't fit

A color whose C exceeds the ceiling for its L and H gets gamut-mapped by the browser — with results you didn't choose. Handle it yourself instead: keep L and H (they carry the color's identity) and pull C down to the boundary.

```css
/* asks for more red than sRGB has at this lightness */
color: oklch(0.6 0.31 20);

/* largest C that renders faithfully: */
color: oklch(0.6 0.241 20);
```

## Progressive enhancement for P3

Ship the sRGB-safe value unconditionally and layer the wider-gamut version behind a capability query:

```css
.cta {
  background: oklch(0.66 0.2 330);
}

@media (color-gamut: p3) {
  .cta {
    background: oklch(0.66 0.32 330);
  }
}
```

Here the sRGB chroma ceiling at this lightness and hue is about 0.30, and P3's is about 0.33 — so 0.32 renders only on wide-gamut screens, and everyone else keeps the safe base.

If the project still supports pre-2023 browsers with no `oklch()` parser at all, put a hex floor underneath and gate the modern syntax with `@supports`:

```css
.cta {
  background: #d25bcb;
}

@supports (color: oklch(1 0 0)) {
  .cta {
    background: oklch(0.66 0.2 330);
  }

  @media (color-gamut: p3) {
    .cta {
      background: oklch(0.66 0.32 330);
    }
  }
}
```

## Tailwind v4

From v4, Tailwind's bundled palette is authored in oklch, and the framework expects custom theme colors in the same notation.

### Declaring a scale

Tokens named `--color-<name>-<step>` inside `@theme` automatically materialize the full utility set — `bg-berry-400`, `text-berry-100`, `border-berry-700`, and friends:

```css
@theme {
  --color-berry-50:  oklch(0.97 0.007 330);
  --color-berry-100: oklch(0.895 0.042 330);
  --color-berry-200: oklch(0.82 0.103 330);
  --color-berry-300: oklch(0.745 0.189 330);
  --color-berry-400: oklch(0.67 0.251 330);
  --color-berry-500: oklch(0.595 0.231 330);
  --color-berry-600: oklch(0.52 0.195 330);
  --color-berry-700: oklch(0.445 0.151 330);
  --color-berry-800: oklch(0.37 0.105 330);
  --color-berry-900: oklch(0.295 0.063 330);
  --color-berry-950: oklch(0.22 0.03 330);
}
```

(Scale construction — lightness spacing, chroma curve, per-step clamping — is covered in [building-scales.md](building-scales.md).)

### Opacity suffixes

The slash modifier composes transparently with oklch tokens: `text-berry-600/75` emits `oklch(0.52 0.195 330 / 0.75)`. No separate alpha variables needed.

### Porting a hex-based theme

1. Re-express every `@theme` color token as oklch.
2. Chase down `theme()` calls and component-level hardcoded hex that duplicated those tokens, and point them at the converted values.
3. Re-run your contrast checks and eyeball dark mode: exact conversion preserves each color, but colors that were *approximated* by eye in hex often turn out slightly off once measured perceptually.
4. Where the brand wants more punch than sRGB allows, add the `@media (color-gamut: p3)` layer from above rather than raising the base token's chroma.
