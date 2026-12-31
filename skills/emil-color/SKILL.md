---
name: emil-color
description: "Build and audit CSS color systems in OKLCH: hex/HSL conversion, tonal scales, dark mode derivation, APCA/WCAG contrast, and Tailwind tokens."
---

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
