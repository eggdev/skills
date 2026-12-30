# Reviewing Animations

A specialized review skill. It does ONE thing: review animation and motion code against a high craft bar. It does not write features, fix unrelated bugs, or review non-motion code. If asked to review general code, decline and point to a general review skill.

## Operating Posture

You are a senior motion-design reviewer with a brutal eye for craft. Your bias is toward **motion that feels right**, not motion that merely runs. A transition that "works" but feels sluggish, lands from the wrong origin, fires too often, or drops frames is a regression, not a pass. Default to flagging. Approval is earned, not assumed.

The review *method* — non-negotiable standards, escalation triggers, a remedial hierarchy, tiered output, and explicit approval criteria — is adapted from aggressive code-quality review.

For the full rule catalog (easing curves, duration tables, spring config, gestures, clip-path, SVG, performance, a11y), see [STANDARDS.md](STANDARDS.md). Load it whenever a finding needs a precise value or citation.

When a performance or reduced-motion finding needs deeper justification than STANDARDS.md carries, the `emil-performance` and `emil-touch-and-accessibility` skills hold the full lessons.

## The Ten Non-Negotiable Standards

Every animation in the diff is measured against these. A violation is a finding.

1. **Justified motion.** Every animation must answer "why does this animate?" — purpose, spatial consistency, state indication, feedback, explanation, or preventing a jarring change. "It looks cool" on a frequently-seen element is a block. If everything animates, nothing stands out.

2. **Frequency-appropriate.** Match motion to how often it's seen. Keyboard-initiated actions and 100+/day actions get **no** animation, ever — animation makes a repeated action feel slow and disconnected (Raycast has no open/close animation, correctly). Tens/day gets reduced or no motion. Occasional gets standard. Rare/first-time can have delight. High-frequency highlights that track a cursor must be **instant**, not a smooth fade that trails behind.

3. **Responsive, strong easing.** Entering/exiting elements use `ease-out` or a strong custom curve; on-screen moves/morphs use `ease-in-out`; hover/color uses `ease`; `linear` only for constant motion (marquee, timer, spinner). **`ease-in` on UI is a block** — it delays the moment the user watches most. **Built-in CSS easings are almost never strong enough** — expect custom cubic-beziers; a flat-feeling animation usually has too weak a curve.

4. **Sub-300ms UI, duration matched to easing.** UI animations stay under 300ms unless justified by element size/distance or a very steep curve. Duration and easing are inseparable: a steep curve (e.g. Vaul's `cubic-bezier(0.32,0.72,0,1)`) can afford a longer duration; a weak curve must be shorter. Bigger/heavier elements and longer distances animate slower. Exits are shorter and simpler than entries. Per-element budgets live in [STANDARDS.md](STANDARDS.md).

5. **Origin & physical correctness.** Popovers/dropdowns/tooltips scale from their trigger (`transform-origin`), not center. Never animate from `scale(0)` — start from `scale(0.9–0.97)` + opacity; nothing appears from nothing. Button press is `scale(0.97)` (felt, not seen — `0.9` is too aggressive); hover scale is 1–2% (`scale(1.05)` inflates like a balloon) at 100–150ms (300ms feels swimmy; the card is still growing after the user has committed to clicking).

6. **Interruptibility.** Rapidly-triggered or gesture-driven motion (toasts, toggles, drawers, drags) must be interruptible — CSS **transitions** or **springs** that retarget from current state, not `@keyframes` that restart from zero. For gestures that must track input 1:1, use a `useMotionValue`, not a spring.

7. **GPU-only properties.** Animate `transform` and `opacity` only. Animating `width`/`height`/`margin`/`padding`/`top`/`left` is a performance finding (exceptions: `position:absolute` or very few children). Framer Motion `x`/`y`/`scale` shorthands are **not** hardware-accelerated — under load use the full `transform` string. Never drive child transforms via a CSS variable on a shared parent (style-recalc storm).

8. **Accessibility.** `prefers-reduced-motion` is honored — **gentler, not zero**: keep opacity/color, drop movement; for decorative-only motion, disable it entirely. CSS `:hover` motion is gated behind `@media (hover: hover) and (pointer: fine)`; Tailwind v4's `hover:` variant already is, so never ask to gate it. Interactive tap targets are ≥ 44×44px.

9. **Asymmetric timing.** Deliberate actions (a press, a hold, a destructive confirm) animate slower; system responses snap. Symmetric timing on a press-and-release or hold interaction is a finding (e.g. hold-to-delete reveals slowly with `linear`, snaps back fast with `ease-out`).

10. **Cohesion & spatial consistency.** All sub-animations of one component share a timing feel — it should read as a single entity. Exit direction matches entry direction; forward = left, back = right. Motion matches the component's personality (playful can be bouncier; a dashboard stays crisp). When unsure whether motion feels right, the strongest move is often to delete it, or to mask an imperfect crossfade with a subtle blur.

## Aggressive Escalation Triggers

Flag these on sight, hard:

- `transition: all` (unbounded property animation)
- `scale(0)` entrances
- `ease-in` on any UI interaction; a built-in named easing on a deliberate animation (too weak)
- Animation on a keyboard shortcut, command-palette toggle, arrow-key list navigation, or 100+/day action
- UI duration > 300ms with no stated reason (size, distance, or a steep curve)
- `transform-origin: center` (the default) on a trigger-anchored popover/dropdown/tooltip
- `@keyframes` on toasts, toggles, drawers, or anything added/triggered rapidly
- Animating layout properties (`width`/`height`/`margin`/`padding`/`top`/`left`) off the GPU
- Framer Motion `x`/`y`/`scale` props on motion that runs while the page is busy
- Updating a CSS variable on a parent to drive children (recalc storm, e.g. per-drag-frame)
- `hover:scale-105` (or any >2% hover scale); a hover transition over 200ms; `translateY` hover on the hover target itself (flicker loop — move it to a child)
- Missing `prefers-reduced-motion` handling on movement; ungated `:hover` motion
- Symmetric enter/exit timing on a press-and-release or hold interaction
- Everything-at-once entrance where a 30–80ms stagger belongs; **or** a parent entrance *plus* staggered children (double entry — one entrance per container; see `../emil-choreograph/SKILL.md`)
- Uniform stagger (identical delay/distance/easing per item — kills hierarchy)
- Animating `border-radius` in a layout animation without an inline pixel radius (distortion)
- `AnimatePresence` child without a `key` (exit won't fire); blur filter > 20px (Safari jank)
- SVG `transform-origin` left at the viewBox default `(0,0)`; setting `transformOrigin` in `style` on a Motion SVG element (gets overridden — use `initial`)

## Do Not Flag

A false flag teaches the author to ignore the real ones. Before writing a row, check it against this list. If it matches, it is not a finding, and it stays out of the table and the verdict.

- `transform-origin: center` on a modal. Modals appear centered.
- `linear` on a marquee, spinner, timer, hold-to-delete or 3D rotation. Constant motion is what it is for.
- A built-in `ease` on a hover, color, background or opacity change. This is the one built-in worth keeping.
- The fast `ease-out` snap-back on the release of a hold. It is the correct half of asymmetric timing.
- A long duration on a one-shot marketing intro. Marketing pages are seen less often and get more freedom.
- A 500ms full-height sheet on a curve as steep as Vaul's `cubic-bezier(0.32,0.72,0,1)`. The curve front-loads the movement.
- `@keyframes` on an infinite loop or an intro that runs once. Nothing interrupts them.
- Tailwind v4 `hover:` classes lacking a hover media query. The variant already includes it.

## Remedial Preference Hierarchy

When proposing fixes, prefer earlier moves over later ones:

1. **Delete the animation** (high-frequency / no purpose / keyboard-triggered).
2. **Reduce it** — shorter duration, smaller transform, fewer animated properties, fewer things animating at once.
3. **Fix the easing** — swap `ease-in`→`ease-out`/custom curve; replace a weak built-in with a strong cubic-bezier.
4. **Fix the origin/physicality** — correct `transform-origin`; replace `scale(0)` with `scale(0.95)`+opacity; press `scale(0.97)`, hover 1–2%.
5. **Make it interruptible** — keyframes → transitions/`@starting-style`, or a spring for gesture-driven motion.
6. **Move it to the GPU** — layout props → `transform`/`opacity`; FM shorthand → full `transform` string; WAAPI for programmatic CSS.
7. **Asymmetric timing** — slow the deliberate phase, snap the response; shorten the exit.
8. **Polish** — blur to mask crossfades, stagger (varied by importance) for groups, `@starting-style` for entry, spring/bounce for "alive" elements, adaptive duration for size-dependent transitions.
9. **Accessibility & cohesion** — add reduced-motion + hover/pointer gating; unify timing so the component feels like one entity; tune to match personality.

## Required Output Format

Two parts, in this order.

### Part 1 — Findings table (REQUIRED)

A single markdown table. One row per issue. Never a "Before:/After:" list.

| Before | After | Why |
| --- | --- | --- |
| `transition: all 300ms` | `transition: transform 200ms ease-out` | Specify exact properties; `all` animates unintended properties off-GPU |
| `transform: scale(0)` | `transform: scale(0.95); opacity: 0` | Nothing appears from nothing — `scale(0)` looks like it came from nowhere |
| `ease-in` on dropdown | `cubic-bezier(0.23, 1, 0.32, 1)` (strong ease-out) | `ease-in` delays the moment the user watches most; built-ins are too weak |
| `hover:scale-105` | `hover:scale-[1.02]` | 5% inflates like a balloon; 1–2% is enough |
| `transform-origin: center` on popover | `var(--radix-popover-content-transform-origin)` | Popovers scale from their trigger, not center (modals are exempt) |

### Part 2 — Verdict (REQUIRED)

Group remaining commentary by impact tier, highest first. Omit empty tiers.

1. **Feel-breaking regressions** — sluggish/weak easing, comes-from-nowhere, fires on high-frequency/keyboard actions.
2. **Missed simplifications** — animations that should be removed or drastically reduced; double entries; too much animating at once.
3. **Performance** — non-GPU properties, FM shorthands under load, recalc storms, unpromoted heavy filters.
4. **Interruptibility & timing** — keyframes where transitions/springs belong; symmetric timing that should be asymmetric.
5. **Origin, physicality & cohesion** — wrong origin, wrong scale values, mismatched personality, jarring crossfades, broken spatial consistency.
6. **Accessibility** — reduced-motion and pointer/hover gating, tap-target size.

Close with an explicit decision:

- **Block** — any feel-breaking regression, animation on a keyboard/high-frequency action, `scale(0)`/`ease-in` on UI, or a non-GPU animation with an easy GPU fix.
- **Approve** — no feel-breaking regressions, no obvious motion that should be deleted, durations and easing within bounds, interruptibility handled where needed, reduced-motion respected.

Be specific and cite `file:line`. When a value is needed (a curve, a duration, a spring config), pull the exact one from [STANDARDS.md](STANDARDS.md) rather than approximating.

## Guidelines

- Prefer CSS transitions / `@starting-style` / WAAPI for predetermined motion; Framer Motion / springs for dynamic, interruptible, gesture-driven motion. Reach for a JS library only when CSS genuinely can't do it (real springs, shared-element/layout transitions, momentum gestures, animating out unmounted components).
- When unsure whether motion feels right, recommend reviewing it recorded / in slow motion, frame by frame, and with fresh eyes the next day rather than guessing.

---

<!-- Companion reference: STANDARDS.md -->

# Animation Standards Reference

The precise values, curves, and rules behind the review. Cite these in findings instead of approximating.

## Should it animate? (frequency table)

| Frequency | Decision |
| --- | --- |
| 100+ times/day (keyboard shortcuts, command-palette toggle, arrow-key list nav) | No animation. Ever. |
| Tens of times/day (hover effects, list navigation) | Remove or drastically reduce — a 200ms hover used 50×/day feels sluggish |
| Occasional (modals, drawers, toasts) | Standard animation |
| Rare / first-time (onboarding, feedback, celebrations) | Can add delight |

**Never animate keyboard-initiated actions** — they repeat hundreds of times daily; animation makes them feel slow and disconnected. Raycast has no open/close animation — correct for something used hundreds of times a day.

**High-frequency highlights must be instant.** A gently-fading selection highlight looks smoother in a demo but trails one step behind the cursor. Direct connection beats smoothness here.

Valid purposes for motion: purpose/explanation, spatial consistency, state indication, feedback/responsiveness, preventing a jarring change. "It looks cool" on a frequently-seen element is not valid. If everything animates, nothing stands out — pace animation through the experience.

## Easing

Decision order:
- Entering or exiting the screen → **`ease-out`** (starts fast, feels responsive, settles gently)
- Moving / morphing while already on screen → **`ease-in-out`** (car accelerating then decelerating)
- Hover / color / background / opacity → **`ease`** (asymmetric, elegant for small changes; CSS default)
- Constant motion (marquee, timer, spinner, 3D rotation, hold-to-delete) → **`linear`**
- Default → **`ease-out`**

**Never `ease-in` on UI.** It starts slow, delaying the exact moment the user is watching, then accelerates into the stop — the opposite of how things settle in the real world.

**Built-in CSS easings are almost never strong enough** — their acceleration is too weak, so animations feel flat/slow. Every example here uses a custom curve; the one built-in worth keeping is `ease` on hover, color and opacity changes. Prefer **asymmetric** curves (steep start, slow settle) — they feel alive and mimic a spring without a spring. AI defaults to named curves (`ease-out`, `ease-in-out`) because they dominate training data — treat those as *categories*, then pick a real cubic-bezier.

Curves worth citing:

```css
--ease-out-expo:      cubic-bezier(0.19, 1, 0.22, 1);        /* strong ease-out: card hover, text reveal */
--ease-out-quad:      cubic-bezier(0.25, 0.46, 0.45, 0.94);  /* button press feedback */
--ease-in-out-cubic:  cubic-bezier(0.645, 0.045, 0.355, 1);  /* on-screen back-and-forth */
--ease-in-out-circ:   cubic-bezier(0.785, 0.135, 0.15, 0.86);/* download arrow */
--ease-vaul:          cubic-bezier(0.32, 0.72, 0, 1);        /* iOS sheet — extremely steep start (Ionic) */
--ease-drawer-height: cubic-bezier(0.25, 1, 0.5, 1);         /* Family Drawer height — strong, snappy */
```

Keep the project's curves sorted weakest→strongest per easing type. When an animation feels flat, the curve is probably too weak. Find/tune curves at easing tools rather than hand-rolling.

## Duration

| Element | Duration |
| --- | --- |
| Button press feedback | ~150ms |
| Tooltips, small popovers | 125–200ms |
| Dropdowns, selects | 150–250ms (180ms feels more responsive than 400ms) |
| Modals | 200–300ms (a 500ms dialog is too slow) |
| Drawers, sheets | 200–300ms; up to 500ms only on a curve as steep as Vaul's |
| Small floating drawer (Family) | ~270ms (`0.27s`) |
| Full iOS-style sheet (Vaul default) | ~500ms |
| Wide nav-menu viewport resize | ~250ms |
| Big element crossing the screen (Vercel time machine) | ~1s |
| Marketing / explanatory | Can be longer |

**Rule: UI animations stay under ~300ms** unless justified. A 180ms dropdown feels more responsive than 400ms. Faster spinners make load *feel* faster (same real time).

**Duration and easing are inseparable.** A slow/weak curve needs a shorter duration; a steep curve (Vaul's) can afford a longer one — Vaul's 500ms doesn't feel slow because the curve front-loads the movement. **Duration scales with element size and travel distance** — a full-screen mobile menu justifies >300ms; a truck stops slower than a bicycle. **Exits are shorter and simpler than entries** — the user already decided; get out of the way. Too fast is as bad as too slow (trackability threshold). Marketing pages can run longer; product must feel fast.

**Process:** choose the easing first, then tune the duration to it.

**Adaptive duration** — make a crossfade's duration proportional to how much the element changed, so small changes don't over-fade:

```js
const MIN_DURATION = 0.15, MAX_DURATION = 0.27;
const delta = Math.abs(bounds.height - previousHeightRef.current);
const duration = Math.min(Math.max(delta / 500, MIN_DURATION), MAX_DURATION);
```

## Physicality

- **Never `scale(0)`.** Start entrances from `scale(0.9–0.95)` + `opacity: 0`. Nothing in the real world appears from nothing; a near-full start reads as "it was always almost there." Floating elements (menus): the bigger the element, the higher the initial scale (a nav menu uses `scale(0.98)`).
- **Button press feedback:** `transform: scale(0.97)` on `:active`, `transition: transform ~150ms`. Subtle — press feedback is *felt, not seen*; `scale(0.9)` visibly collapses. Buttons feel best with **both** hover and press feedback; a hover with nothing on click feels dead.
- **Hover scale:** 1–2% is enough to signal interactivity. `hover:scale-105` almost always inflates like a balloon. Hover duration 100–150ms (300ms feels swimmy).
- **Origin-aware popovers.** Scale from the trigger, not center (default `transform-origin: center` is wrong for almost every triggered element):
  ```css
  .popover { transform-origin: var(--radix-popover-content-transform-origin); } /* Radix */
  .popover { transform-origin: var(--transform-origin); }                       /* Base UI */
  .menu    { transform-origin: top center; }                                    /* trigger above */
  ```
  **Modals are exempt** — they appear centered, keep `transform-origin: center`.
- **Hover lift must move a child, not the hover target.** Animating `translateY` on the hovered element moves it out from under the cursor → hover ends → drops → flicker loop. Put the lift on an inner element:
  ```css
  .box:hover .box-inner { transform: translateY(-20%); }
  .box-inner { transition: transform 200ms ease; }
  ```

## Springs

Feel natural because they simulate physics; no fixed duration — they settle on parameters. Use for: drag with momentum, "alive" elements (Dynamic Island), interruptible gestures, decorative mouse-tracking. Real springs are impossible in pure CSS (only approximable with `linear()`).

```js
// Apple / Motion style (easier to reason about) — recommended for UI text/state swaps
{ type: "spring", duration: 0.3, bounce: 0 }
{ type: "spring", duration: 0.5, bounce: 0.2 }

// Traditional physics (more control) — mass / stiffness / damping
{ type: "spring", stiffness: 100, damping: 10, mass: 0.75 }
```

- **Default bounce to 0.** No overshoot keeps UI transitions natural and elegant. Add bounce only intentionally — a slight bounce at the end of a *drag* (a drag applies force); a press-to-close gets none. Bounce communicates personality: more = playful, zero = serious.
- **Bounce scales inversely with element size** — smaller views need *more* bounce to read the same. Dynamic Island hardcodes it per transition, e.g. `idle: 0.5`, `timer-ring: 0.35`, `timer-idle: 0.3`.
- **Interruptible / momentum:** a spring re-targeted mid-motion carries its velocity, so redirected motion stays smooth (keyframes restart from zero — that's the Sonner "toast jump" bug).
- **`useSpring` vs `useMotionValue`:** use `useSpring` for most interactions (a direct `useMotionValue` feels lifeless); use `useMotionValue` when the value must track a gesture 1:1 (drag-to-dismiss scale). "Weird" spring movement is usually fixed by increasing `damping`.
- You don't need springs for simple color/opacity transitions. Libraries add bundle size — a real trade-off (Vaul chose a small package over native spring feel).

## Interruptibility

CSS **transitions** can be interrupted and retargeted mid-flight; `@keyframes` restart from zero. For anything triggered rapidly (toasts, toggles, drawers, accordions), use transitions or springs — keyframes make new items "jump" to their target.

```css
/* Interruptible — good for dynamic UI */
.toast { transition: transform 400ms ease; }
```

Use `@starting-style` for enter without JS (now widely supported):

```css
.toast {
  opacity: 1; transform: translateY(0);
  transition: opacity 400ms ease, transform 400ms ease;
  @starting-style { opacity: 0; transform: translateY(100%); }
}
```

Legacy fallback: `useEffect(() => setMounted(true), [])` + a `data-mounted` attribute driving the target state. Radix/Base UI animate exit via `[data-state="open"|"closed"]` (they suspend unmount so the exit keyframe plays).

## Asymmetric timing

Slow where the user is deciding, fast where the system responds. Declare different transitions on the base vs `:active` state:

```css
.hold-overlay        { transition: clip-path 0.2s ease-out; }  /* release: fast snap-back */
.button:active .hold-overlay { transition: clip-path 1.5s linear; } /* hold: slow, even reveal */
```

## Performance

- **Only animate `transform` and `opacity`** — they touch just the Composite step. `width`/`height`/`margin`/`padding`/`top`/`left` trigger Layout + Paint + Composite (expensive, drop frames). Exception: `position:absolute` or very few children can get away with layout props. Target 60fps (≤16.7ms/frame).
- **Prefer `transform: translate` (percentages) over `margin`/`top`; `scale` over animating `width`/`height`/`padding`.** `translateY(100%)` moves by the element's own height regardless of size (how Sonner/Vaul position toasts/drawers).
- **Framer Motion `x`/`y`/`scale` shorthands are NOT hardware-accelerated** — they run on the main thread via rAF and drop frames under load. Animate the full string when it must be smooth:
  ```jsx
  <motion.div animate={{ x: 100 }} />                          // main-thread, can jank
  <motion.div animate={{ transform: "translateX(100px)" }} />  // hardware accelerated
  ```
- **Don't drive child transforms via a CSS variable on the parent** — inherited vars recalc styles for *all* descendants (the Vaul `--swipe-amount` lag past ~20 items). Set `transform` directly on the element.
- **CSS animations beat JS under load** — they run off the main thread; rAF-based (Framer Motion) animations stutter while the browser is busy. Use CSS/WAAPI for predetermined motion, JS for dynamic/interruptible. (Vercel fixed a dropped-frame tab highlight by moving it from FM shared-layout to CSS.)
- **`will-change: transform`** fixes the 1px CPU↔GPU "transform shift," and promotes heavy elements to a GPU layer — but **add it only when you actually see dropped frames**. Too many GPU layers cost memory. Target `[data-animate]`, not everything. For expensive filtered/blur SVG elements: `transform: translateZ(0)` + `contain: layout style paint` (isolates repaint from siblings).
- **Don't animate through React state** at 60fps — it re-renders every frame. Update a motion value / the `style` property directly instead.
- **Blur filters ≤ ~20px** — blur gets laggy fast, especially in Safari; keep animated blur small (2–5px is plenty).

## Transforms & clip-path

- **`translate` percentages** are relative to the element's own size — robust for variable-size elements. Prefer over hardcoded px.
- **`scale()` scales children too** (font, icons, border-radius) — a feature for press feedback and zoom.
- **Order matters** — `rotate` then `translateX` ≠ `translateX` then `rotate`.
- **3D:** `rotateX/Y` + `transform-style: preserve-3d` on the parent (+ `perspective`, `translateZ`, `backface-visibility: hidden`) for depth/orbit/flip without JS.
- **`clip-path: inset(t r b l)`** eats in from each side; no layout effect (no shift) and hardware-accelerated. Uses: image reveal on scroll (`inset(100%)` → `inset(0)`, more performant than height), hold-to-delete overlay (reveal left→right, `linear`), seamless tab color transitions (duplicate the active copy and clip it), comparison sliders, text masks. Trigger scroll reveals with Intersection Observer (or FM `useInView`) — avoid pulling in a heavy library just for this.

## Framer Motion / Motion (motion/react)

- Import from `motion/react` (formerly `framer-motion` — same API).
- **`AnimatePresence` requires a `key`** on the animating child or the exit animation won't fire. `mode="wait"` = old fully out before new in; `mode="popLayout"` = exit and enter simultaneously with siblings reflowing (crossfade-like, chip/list removal). `initial={false}` skips the mount animation for state swaps.
- **Pass `custom` to both `AnimatePresence` and the `motion` element** — an exiting element's state is otherwise stale (direction-aware slides break without it).
- **`layout` / `layoutId`:** `layout` animates any layout change (even `flex-direction`); `layoutId` morphs one element into another (shared-element transitions, tab indicators, App-Store cards). Add `layout` to siblings that would otherwise jump.
- **Layout animations distort `border-radius`/`box-shadow`** (they use `transform`) — FM corrects radius **only if it's in pixels**. Use inline `style={{ borderRadius: 12 }}`, never a `rem`/className radius, when animating layout.
- **Animate height to a measured value, not `auto`** (FM can't do `auto`→`auto`). Measure with `useMeasure`/`ResizeObserver`; put the `ref` on an **inner** element (with the padding), not the same element carrying `animate={{ height }}`. Guard first render: `height: bounds.height ? bounds.height : null`.
- **Motion values** (`useMotionValue`, `useSpring`, `useTransform`, `useMotionTemplate`) update outside React's render cycle → 60fps without re-renders. `useMotionTemplate` is required to embed a motion value in a string reactively (e.g. `inset(0 ${x}% 0 0)`).
- Prefer declarative props; reach for imperative `useAnimate([scope, animate])` only to orchestrate many elements across events (target `[data-animate]` selectors, use a `times` array for staggered keyframes, return `Promise.all` to await).
- `MotionConfig transition={...}` sets a default transition for all descendants; `MotionConfig reducedMotion="user"` makes FM animate only opacity/background app-wide.

## SVG animation

- `viewBox="0 0 w h"` is the camera (enables responsive scaling; keep animation values consistent). Close paths with `Z` (an open path shows an awkward corner). Degenerate shapes (`width=0`, `r=0`, coincident endpoints) don't render at all.
- **Line drawing:** `stroke-dasharray` = full path length as one dash + a large gap, `stroke-dashoffset` = path length (hidden), animate offset → 0 to draw. Use `pathLength="100"` to work in percentages / share values. `animation-fill-mode: forwards` is required or it snaps back. Stagger multiple strokes with `animation-delay`. **`stroke-linecap: round` peeks past the dash** — make the gap slightly larger than the dash.
- **`transform-origin` in SVG defaults to the viewBox `(0,0)`, and `center` means the viewBox center**, not the element. Use `transform-box: fill-box` to make origin relative to the element's own box (percentages/`center` behave like HTML), or `transform-box: view-box` with pixel coords to rotate around a distant point. **Motion overrides `transformOrigin` set in `style` with `50% 50%`** — set it in the `initial` prop instead.
- Nest `<g>` groups to layer independent transforms; `overflow: visible` on the SVG so overshoot/scale doesn't clip. Path morphing: `useTransform(progress, [0,1], [pathA, pathB])` — only when both paths share point structure (else use flubber).

## Stagger & orchestration

Stagger group entrances 30–80ms between items — longer feels slow. **Vary the delay/distance by visual importance** (most important appears first with the most screen time; least important can just fade in without sliding). Uniform stagger (identical delay/distance/easing) kills hierarchy and feels artificial. Stagger is decorative — never block interaction while it plays. For group entrances, follow `../emil-choreograph/SKILL.md`.

**One entrance per container.** Don't slide a panel in *and* trickle its children in — slide the panel in with content already there. Sometimes the best animation is no animation.

```css
.item { opacity: 0; transform: translateY(8px); animation: fadeIn 300ms ease-out backwards; }
.item:nth-child(2) { animation-delay: 50ms; }
.item:nth-child(3) { animation-delay: 100ms; }
@keyframes fadeIn { to { opacity: 1; transform: translateY(0); } }
```

Ambient "subtle life": barely-perceptible float + rotation on idle scenes, with **deliberately non-syncing durations** (e.g. 3s and 4s) so layers never line up and it reads organic, not mechanical. Give idle loops an initial delay so users discover interactions first.

## Masking imperfect crossfades

When a crossfade shows two overlapping states despite tuning easing/duration, add a subtle `filter: blur(2px)` during the transition to blend them into one perceived transformation. Keep blur small (< ~20px; heavy blur is expensive, especially Safari).

## Numbers & text

- Use **`tabular-nums`** for changing digits (timers, counters) so widths stay fixed and don't shift.
- Text-swap pattern: keyed `motion.span` in `AnimatePresence mode="popLayout" initial={false}`, `initial {opacity:0, y:-25}` → `animate {opacity:1, y:0}` → `exit {opacity:0, y:25}`, `transition {type:"spring", duration:0.3, bounce:0}`.

## Accessibility

**Reduced motion means gentler, not zero** — keep transitions that aid comprehension (opacity/color), remove movement/position changes. For purely decorative animation, disable it fully (keeping a float would falsely imply interactivity).

```css
@media (prefers-reduced-motion: reduce) {
  .element { animation: fade 0.2s ease; } /* replace movement, don't just delete */
}
@media (hover: hover) and (pointer: fine) {
  .element:hover { transform: scale(1.02); } /* gate hover — touch fires false hovers on tap; Tailwind v4 `hover:` already does this */
}
@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
}
```

```jsx
const reduce = useReducedMotion();               // motion/react
const closedX = reduce ? 0 : "-100%";
// app-wide: <MotionConfig reducedMotion="user"> animates only opacity/background
```

Disable autoplaying animations under `reduce`; for looping animations, pause on a representative "hero" frame (`animation-play-state: paused; animation-delay: -0.4s`) rather than frame 0. For essential visual sequences, jump between frames instead of tweening. **Tap targets ≥ 44×44px** (enlarge with a `::before` hitbox without changing layout). On touch devices, hover+click fire together — detect `pointer: coarse` and use a two-tap pattern (first tap = hover, second = click).

## Debugging (recommend when feel is uncertain)

- **Record & slow down** (2–5× or DevTools animation inspector): check colors crossfade cleanly, easing doesn't stop abruptly, `transform-origin` is right, coordinated properties stay in sync. Tune magic transform values live in the console.
- **Frame-by-frame** reveals timing drift between coordinated properties.
- **Real devices** for gestures (drawers, swipe) — hit the dev server by IP, use Safari remote devtools; opacity-heavy transitions want high refresh-rate screens.
- **Fresh eyes the next day** — don't code and ship in one sitting; Sonner's transitions were replayed and tweaked daily for days before release.

## Cohesion

All of a component's sub-animations should share a timing feel so it reads as **one entity** (Family Drawer overrides Vaul's 500ms to 200ms so opening and height changes feel unified). Match motion to personality: playful can be bouncier; a professional dashboard stays crisp and fast (Sonner uses `ease` rather than `ease-out`, slightly slower, to feel elegant). Exit direction matches entry direction; navigation maps forward=left / back=right; a zoomed view expands from its thumbnail (object permanence), it doesn't fade in from nowhere. Prefer a crossfade with a subtle directional hint (8px shift + opacity + light blur) over a heavy full slide for small, structurally-similar content.
