# Building Animations

The complete builder's guide to motion that feels right. Use it to make decisions first, then implement. It does not audit a codebase (that's `emil-improve-animations`), hunt for places that could animate (that's `emil-find-animation-opportunities`), or build for React Native (that's `emil-animate-expo`).

## Core Philosophy

An animation feels right when it satisfies three things at once:

1. **It feels natural.** It mirrors the physics of the real world. Nothing around us moves at a constant speed or appears out of nowhere — so `linear` easing feels lifeless and `scale(0)` entrances feel wrong.
2. **It has a purpose.** You can answer "why does this animate?" in one sentence, and neither you nor the user is surprised or annoyed by it.
3. **It's made with taste.** Taste is trained, not innate — the ability to tell good motion from bad and justify why. In a world where everyone's software works, taste is the differentiator.

Two consequences run through everything below:

- **Unseen details compound.** Most motion details users never consciously notice — that's the point. The aggregate of invisible correctness is what makes an interface feel expensive.
- **If everything animates, nothing stands out.** Motion is a spice, not the meal. Pace it through the experience; the more you add, the less each one is worth.

## Load These When Implementing

This file is the decision layer. When you move to code, load the companion reference for the exact recipe:

- **[css-techniques.md](css-techniques.md)** — transitions vs keyframes, transforms, `clip-path`, `@starting-style`, stagger, hover patterns, 3D.
- **[framer-motion.md](framer-motion.md)** — `motion/react`: `initial`/`animate`/`exit`, spring configs, `AnimatePresence` modes, `layout`/`layoutId`, motion values & hooks, animating height, and the component recipes (drawer, crossfade, morph, shared-element, trash).
- **[svg-animation.md](svg-animation.md)** — `viewBox`, line-drawing (`stroke-dashoffset`), `transform-box`/origin, path morphing, shakes, ambient "life."

Err on the side of loading a reference rather than approximating a value.

**CSS is the default tool.** Enter and exit for dropdowns, modals, and sheets is CSS on Radix's `[data-state]` (Base UI: `[data-starting-style]` and `[data-ending-style]`), including sheets of unknown height, because `translateY(100%)` always hides an element by exactly its own height. Do not add Motion for these. Add it only for what CSS cannot do: real springs, layout and shared-element animation, exits of elements React has already unmounted. A sheet that needs drag-to-dismiss uses Vaul.

## The Animation Decision Framework

Answer these in order **before** writing animation code.

### 1. Should this animate at all?

Match motion to how often the user sees it:

| Frequency | Decision |
| --- | --- |
| 100+/day (keyboard shortcuts, command-palette toggle, arrow-key list nav) | **No animation. Ever.** |
| Tens/day (hover effects, list navigation) | Remove or drastically reduce |
| Occasional (modals, drawers, toasts) | Standard animation |
| Rare / first-time (onboarding, feedback, celebrations) | Can add delight |

**Never animate keyboard-initiated actions** — they repeat hundreds of times a day; animation makes them feel slow and disconnected. Raycast has no open/close animation — that's correct for something opened hundreds of times a day. A high-frequency selection highlight should be **instant** (track the cursor exactly), not a smooth fade that trails one step behind.

### 2. What's the purpose?

Every animation needs one of: **explanation** (marketing/onboarding), **feedback/responsiveness** (a button that reacts to a press), **spatial consistency** (an element enters and exits the same way), **state indication**, **preventing a jarring change** (a toast that eases in instead of popping), or — rarely — **delight** (reserved for interactions seen seldom, so it stays a pleasant surprise). "It looks cool" on a frequently-seen element is not a purpose.

### 3. Then pick the ingredients

Easing → duration → physicality → (spring?) → interruptibility → performance → accessibility. The rest of this file is those ingredients.

## Easing

Easing is the single most important part of an animation — it can make a bad animation look great or a great one feel wrong.

| Situation | Curve |
| --- | --- |
| Entering or exiting the screen | **`ease-out`** (fast start, gentle settle — feels responsive) |
| Moving / morphing while already on screen | **`ease-in-out`** (car accelerating then braking) |
| Hover / color / background / opacity | **`ease`** (asymmetric, elegant for small changes; CSS default) |
| Constant motion (marquee, spinner, timer, hold-to-delete) | **`linear`** |
| Default | **`ease-out`** |

**Never use `ease-in` on UI.** It starts slow — delaying the exact moment the user is watching — then accelerates into the stop, the opposite of how things settle.

**Built-in named curves are almost never strong enough.** Their acceleration is too weak, so animations feel flat. Every course example uses a **custom** curve; the one built-in worth using is `ease` on hover. Prefer **asymmetric** curves (steep start, slow settle) — they feel alive and mimic a spring without one. When an animation feels flat, the curve is probably too weak, not the duration.

Curves worth reaching for:

```css
--ease-out-expo:      cubic-bezier(0.19, 1, 0.22, 1);        /* strong ease-out: hovers, reveals */
--ease-out-quad:      cubic-bezier(0.25, 0.46, 0.45, 0.94);  /* button press */
--ease-in-out-cubic:  cubic-bezier(0.645, 0.045, 0.355, 1);  /* on-screen back-and-forth */
--ease-vaul:          cubic-bezier(0.32, 0.72, 0, 1);        /* iOS sheet — extremely steep start; pair with 500ms */
--ease-drawer-height: cubic-bezier(0.25, 1, 0.5, 1);         /* snappy height change */
```

**Pair entering and exiting elements to the same direction and curve family** so the interaction reads as one coherent space.

## Duration

Keep UI animations **under ~300ms** unless justified. A 180ms dropdown feels more responsive than a 400ms one. Faster spinners make loads *feel* faster.

| Element | Duration |
| --- | --- |
| Button press | ~150ms |
| Tooltips, small popovers | 125–200ms |
| Dropdowns, selects | 150–250ms |
| Modals, drawers | 200–500ms |
| Sheet on `--ease-vaul` | 500ms — the steep start is what makes it not feel slow; a shorter duration feels too fast |
| Small floating drawer | ~270ms |
| Wide menu resize | ~250ms |
| Big element crossing the screen | up to ~1s |

**Duration and easing are inseparable.** A steep curve can afford a longer duration (Vaul's 500ms doesn't feel slow because the curve front-loads the movement); a weak curve must be shorter. **Choose the easing first, then tune duration to it.** Duration scales with **element size and travel distance** (a bigger element is heavier). **Exits are shorter and simpler than entries** — the user already decided; get out of the way. Too fast is as bad as too slow. Marketing pages can run longer; product must feel fast.

For transitions whose size varies (an auto-height drawer), make duration **proportional to how much changed** so small changes don't over-animate — see the adaptive-duration recipe in [framer-motion.md](framer-motion.md).

## Physicality

- **Never animate from `scale(0)`.** Start entrances from `scale(0.9–0.95)` + `opacity: 0`. Nothing appears from nothing; a near-full start reads as "it was always almost there." Bigger floating elements start closer to 1 (a nav menu uses `scale(0.98)`).
- **Button press:** `transform: scale(0.97)` on `:active`, `transition: transform ~150ms`. Press feedback is *felt, not seen* — `scale(0.9)` visibly collapses. Buttons feel best with **both** hover and press feedback; hover with nothing on click feels dead.
- **Hover scale:** 1–2% is plenty (`scale(1.02)`). `hover:scale-105` inflates like a balloon. Hover duration 100–150ms.
- **Origin-aware popovers.** Scale from the **trigger**, not the center (the CSS default `transform-origin: center` is wrong for almost every triggered element). Use the library's variable:
  ```css
  .popover { transform-origin: var(--radix-popover-content-transform-origin); } /* Radix */
  .popover { transform-origin: var(--transform-origin); }                       /* Base UI */
  .menu    { transform-origin: top center; }                                    /* trigger above */
  ```
  **Modals are exempt** — they appear centered, keep `transform-origin: center`.
- **Never put a hover lift on the hover target itself.** Animating `translateY` on the hovered element moves it out from under the cursor → hover ends → it drops → flicker loop. Move the lift to an inner child; the parent stays under the cursor.

## Springs

Springs simulate physics (mass, stiffness/tension, damping) with no fixed duration, so they feel organic and alive. Reach for them for: drag with momentum, "alive" elements (Dynamic Island), interruptible gestures, and cursor-following. Simple color/opacity changes don't need a spring. Real springs are impossible in pure CSS (only approximable with `linear()`).

```js
// Apple / Motion style (easier to reason about) — great for UI text/state swaps
{ type: "spring", duration: 0.3, bounce: 0 }
{ type: "spring", duration: 0.5, bounce: 0.2 }
// Physics form (more control)
{ type: "spring", stiffness: 100, damping: 10, mass: 0.75 }
```

- **Default bounce to 0.** No overshoot keeps UI natural and elegant. Add bounce only intentionally — a slight bounce at the *end of a drag* (a drag applies force); a press-to-close gets none. Bounce is personality: more = playful, zero = serious.
- **Bounce scales inversely with element size** — smaller elements need *more* bounce to read the same amount.
- **Springs are interruptible** — redirected mid-motion, they carry velocity, so gestures the user reverses stay smooth. This is why the Sonner toast bug (new toast jumping) was a keyframe/interruptibility problem.
- **"Weird" spring motion is usually fixed by increasing `damping`.**

## Interruptibility

Anything triggered rapidly (toasts, toggles, drawers, accordions, drags) must animate **from its current state**, not restart. CSS **transitions** and **springs** are interruptible; `@keyframes` restart from zero and make new items jump. Prefer transitions/springs for dynamic UI, and `@keyframes` only for autonomous, looping, or one-shot motion. Use `@starting-style` to animate an enter without JS — see [css-techniques.md](css-techniques.md).

## Performance

**The golden rule: only animate `transform` and `opacity`.** They run on the GPU (Composite step only). `width`/`height`/`margin`/`padding`/`top`/`left` trigger Layout + Paint + Composite and drop frames. Prefer `transform: translate` (percentages — relative to the element's own size) over `margin`/`top`, and `scale` over animating dimensions. Target 60fps (≤16.7ms/frame).

- **Framer Motion `x`/`y`/`scale` shorthands are not hardware-accelerated** — they run on the main thread via rAF. When motion must stay smooth under load, animate the full `transform` string.
- **Don't drive child transforms through a CSS variable on a shared parent** — inherited vars recalc styles for all descendants (the Vaul lag past ~20 items). Set `transform` directly on the element.
- **CSS/WAAPI beat JS under load** — they run off the main thread. Use CSS for predetermined motion, JS for dynamic/interruptible.
- **`will-change: transform`** fixes 1px GPU/CPU shift and promotes heavy/filtered elements to their own layer — but add it (and `contain: layout style paint`, `translateZ(0)`) **only once you see dropped frames**; too many layers cost memory.
- **Keep animated `blur()` ≤ ~20px** — blur gets laggy fast, especially in Safari.

For the full frame-budget model (the Layout/Paint/Composite pipeline, main-thread vs GPU, React re-renders, and a diagnosis checklist for dropped frames), use the `emil-performance` skill (its `animation.md`).

## Stagger, hierarchy & orchestration

Stagger group entrances 30–80ms apart — longer feels slow, and stagger is decorative so it must never block interaction. **Vary the delay and distance by visual importance**: the most important element appears first with the most screen time; the least important can just fade in without sliding. **Uniform stagger** (identical delay/distance/easing per item) kills hierarchy and feels artificial.

**One entrance per container.** Don't slide a panel in *and* trickle its children in — slide it in with content already there. Sometimes the best animation is no animation.

## Cohesion & spatial consistency

- All of a component's sub-animations should share a timing feel so it reads as a **single entity** (the Family Drawer overrides Vaul's 500ms to 200ms so opening and height changes feel unified).
- **Exit direction matches entry direction**; navigation maps **forward = left, back = right**. A zoomed view expands from its thumbnail (object permanence) — it doesn't fade in from nowhere.
- Match motion to the component's **personality** — playful can be bouncier; a dashboard stays crisp (Sonner uses `ease`, slightly slower, to feel elegant).
- Prefer a **crossfade with a subtle directional hint** (8px shift + opacity + light blur) over a heavy full slide for small, structurally-similar content.
- When a crossfade shows two overlapping states despite tuning, add a subtle **`filter: blur(2px)`** during the transition to blend them into one perceived transformation.

## Accessibility

**Reduced motion means gentler, not zero.** Keep transitions that aid comprehension (opacity/color); remove movement and position changes. For purely decorative motion, disable it entirely (a lingering float would falsely imply interactivity).

```css
@media (prefers-reduced-motion: reduce) {
  .element { animation: fade 0.2s ease; } /* replace movement, don't just delete */
}
@media (hover: hover) and (pointer: fine) {
  .element:hover { transform: scale(1.02); } /* gate hover — touch fires false hovers on tap; Tailwind v4 `hover:` already does this, so never add a gate to it */
}
```

In Framer Motion, `useReducedMotion()` branches values, and `<MotionConfig reducedMotion="user">` animates only opacity/background app-wide. Make tap targets **≥ 44×44px** (enlarge with an invisible `::before` hitbox). On touch, hover+click fire together — detect `pointer: coarse` and use a two-tap pattern (first tap = hover, second = click).

For reduced motion beyond this one animation (autoplaying media, looping animation, smooth scrolling), use the `emil-touch-and-accessibility` skill.

## Process

Great animations take iteration, not one sitting.

- **Record and scrub** the reference (and your own work) frame by frame; tune magic transform values live in the console.
- **Don't code and ship in one sitting** — review with fresh eyes the next day (Sonner's transitions were replayed and tweaked daily for days).
- **Test gestures on real devices** (hit the dev server by IP; opacity-heavy motion wants high-refresh screens).
- Steal like an artist: recreate great animations by studying proven products rather than inventing patterns.

## Review Format (when asked to review)

If asked to review animation code, output a single markdown table — never a "Before:/After:" list.

| Before | After | Why |
| --- | --- | --- |
| `transform: scale(0)` | `transform: scale(0.95); opacity: 0` | Nothing appears from nothing |
| `ease-in` on dropdown | strong `ease-out` custom curve | `ease-in` delays the moment the user watches most |
| `hover:scale-105` | `hover:scale-[1.02]` | 5% inflates; 1–2% is enough |
| `transform-origin: center` on popover | `var(--radix-popover-content-transform-origin)` | Popovers scale from their trigger (modals stay centered) |

For a dedicated, exhaustive reviewer with a strict block/approve verdict, use the `emil-review-animations` skill. To name an effect, use `emil-animation-vocabulary`.

---

<!-- Companion reference: css-techniques.md -->

# CSS Animation Techniques

Implementation recipes for CSS motion. Load from [SKILL.md](SKILL.md) when writing CSS.

## Transitions vs keyframes — which to reach for

**Use a CSS transition when** the change is triggered by user interaction (hover, click, state change) and might be interrupted or retargeted mid-flight (Sonner toasts shifting position). Transitions interpolate from the *current* value, so they're smooth when reversed.

**Use `@keyframes` when** the animation runs automatically (page-load intro), loops infinitely (marquee, spinner), has multiple steps (pulse, shake), or is a one-shot enter/exit that never needs interruption. Keyframes restart from zero, so they're the wrong tool for anything toggled rapidly.

## Transitions

`transition` is shorthand for `property duration timing-function delay`:

```css
.button { transition: transform 0.2s ease; }
```

Rules:
- **Put the transition on the base state, not only `:hover`** — otherwise the return to default is instant.
- **Avoid `transition: all`** — be explicit so you never animate an unintended property. For several properties sharing timing, use `transition-property`:
  ```css
  .button {
    transition: 0.2s ease;
    transition-property: color, background-color, border-color;
  }
  ```
- Write `ease` out explicitly — people wrongly assume the default is `linear` (it's `ease`).
- Declare `transition-delay` separately for readability rather than as the 4th shorthand value.

### Enter animation with `@starting-style` (no JS)

The modern way to animate an element in on first render:

```css
.toast {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 400ms ease, transform 400ms ease;
  @starting-style {
    opacity: 0;
    transform: translateY(100%);
  }
}
```

Legacy fallback: mount with an initial state, then flip a `data-mounted` attribute in `useEffect(() => setMounted(true), [])` and transition to the target.

Radix animates **exit** via `[data-state="open"|"closed"]` (it suspends unmount so the closing keyframe plays). Base UI uses `[data-starting-style]` and `[data-ending-style]` with a transition instead:

```css
@keyframes scaleIn  { from { opacity: 0; scale: 0.98; } to { opacity: 1; scale: 1; } }
@keyframes scaleOut { to { opacity: 0; scale: 0.98; } }              /* omit `from` — inherits current */
.content[data-state="open"]  { animation: scaleIn  200ms ease; }
.content[data-state="closed"]{ animation: scaleOut 200ms ease; }
```

## Keyframes

```css
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
.el { animation: fade-in 1s ease; }
```

- `animation-fill-mode: forwards` keeps the end state (most common — dialogs/popovers). `backwards` applies the first keyframe before the animation starts (useful for delayed enters so you don't set initial styles by hand). `both` does both.
- Omitting `0%`/`100%` makes CSS use the element's existing values there (`@keyframes blink { 50% { visibility: hidden; } }`).
- `animation-iteration-count: infinite` for loops; `animation-direction: alternate` for back-and-forth; `animation-play-state: paused` to pause (transitions can't).
- Re-trigger a keyframe animation in React by changing the element's `key`.

## Transforms

Transform moves/rotates/scales without affecting document flow (siblings lay out as if it hadn't moved).

- **`translate` percentages are relative to the element's own size** — `translateY(100%)` moves it down by its own height regardless of dimensions (how Sonner/Vaul position toasts/drawers). Prefer percentages over hardcoded px. Prefer `translateX`/`translateY` over `translate(x,y)`.
- **`scale` scales children too** (font, icons, `border-radius`) — a feature for press feedback and zoom. Almost never animate from `scale(0)`; combine ~`0.9` with opacity instead.
- **Rotation looks best with `ease-in-out`** (natural accel/decel). Pure constant rotation (loaders, coins) uses `linear`.
- **Order matters** — `rotate` then `translateX` ≠ `translateX` then `rotate`.
- **`transform-origin`** defaults to center; set it to the trigger for origin-aware popovers.

### 3D

```css
.parent { perspective: 500px; transform-style: preserve-3d; }
.child  { transform: rotateY(20deg) translateZ(74px); backface-visibility: hidden; }
```

- `preserve-3d` on the parent lets children live in real 3D space (needed for orbits, depth, a child going behind another).
- `translateZ` needs `perspective` on the parent to be visible; closer to z0 = more pronounced.
- Orbit = `rotateY` for the revolution + `translateZ` for the radius, with a counter-`rotateY` to keep the element facing front.

### Stacked cards / toasts (Sonner)

Mix `translateY` (negative = up) and `scale`, driven by an inverted `--index` so you can add cards without touching CSS:

```css
.card {
  --scale-increment: 0.05;
  --translate-increment: -13%;
  transform:
    scale(calc(1 - var(--index) * var(--scale-increment)))
    translateY(calc(var(--index) * var(--translate-increment)));
}
```

Pass `style={{ "--index": LENGTH - 1 - i }}` so the front card is index 0.

## Hover patterns

**Fix hover flicker** (lift moving the element out from under the cursor) by moving a child, not the hover target:

```css
.box:hover .box-inner { transform: translateY(-20%); }
.box-inner { transition: transform 200ms ease; }
```

**Make hover-revealed info keyboard-accessible and touch-safe:**

```css
.card:hover .desc, .card:focus-visible .desc { transform: translateY(0); }
@media (hover: hover) and (pointer: fine) { .card:hover { background: blue; } }
```

Use `:focus-visible` (keyboard) not `:focus` (also fires on click). In Tailwind v4 `hover:` is already gated to devices that support hover.

**Reveal by pushing out of an `overflow: hidden` container**, accounting for margin so it fully hides:

```css
.container { overflow: hidden; }
.item { --margin: 6px; transform: translateY(calc(100% + var(--margin) + 1px)); } /* +1px if an outside shadow acts as a border */
```

## clip-path

`clip-path` clips an element to a shape with **no layout effect** (no shift) and is **hardware-accelerated** — often better than animating `width`/`height`. `inset(top right bottom left)` eats in from each side; `inset(100%)` hides the whole element, `inset(0)` shows it.

Common patterns:

- **Image reveal on scroll** — animate `inset(100%)` → `inset(0)`; more performant than height and avoids layout shift. Trigger with Intersection Observer (or FM `useInView` with `once`/`margin`) so the user actually sees it.
- **Comparison slider** — overlay two images; the top one gets `clip-path: inset(0 50% 0 0)`, adjusted by drag.
- **Seamless tab highlight** — duplicate the tab list styled active, clip it to the active tab, animate the clip on click (avoids color-transition timing problems).
- **Hold-to-delete** — a red `position:absolute; inset:0` overlay hidden from the right (`inset(0 100% 0 0)`), revealed left→right while held. Reveal slowly and evenly, snap back fast — **asymmetric transitions**:
  ```css
  .hold-overlay { transition: clip-path 0.2s ease-out; }          /* release: fast */
  .button:active .hold-overlay { transition: clip-path 1.5s linear; } /* hold: slow, even */
  .button:active { transform: scale(0.97); }
  ```

## Stagger (CSS)

Split into per-item elements, pass an `--index`, and delay by it. Letters/inline elements need `display: inline-block` (transforms need a box) and `overflow: hidden` on the container to hide their initial position; use `animation-fill-mode: backwards` so they aren't visible before starting.

```css
.item { animation: enter 0.6s ease both; animation-delay: calc(var(--delay) * var(--stagger)); --delay: 120ms; }
@keyframes enter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
```

For a self-drawing check/reveal, stagger with `animation-delay`; see [svg-animation.md](svg-animation.md).

---

<!-- Companion reference: framer-motion.md -->

# Framer Motion / Motion for React

Recipes for `motion/react` (formerly `framer-motion` — same API, only the import path changed). Load from [SKILL.md](SKILL.md) when building JS-driven or interruptible motion.

## When to reach for it (vs CSS)

Prefer CSS when you can get the same result in reasonable time (hover, simple enter/exit via Radix `[data-state]`, marquees). Reach for Framer Motion when CSS genuinely can't do it:

- real **spring physics** and interruptible, momentum gestures
- **layout** changes and properties CSS can't animate (`flex-direction`, `justify-content`)
- **shared-element / morph** transitions (`layoutId`)
- animating **out unmounted** components (`AnimatePresence`)

Its main cost is bundle size — a real consideration on size-sensitive pages (Vercel avoided it in Next.js docs; a project already using it reaches for it freely).

## Basics

```jsx
import { motion, AnimatePresence } from "motion/react";

<motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} />
```

Values interpolate in JS, outside React's render cycle — no re-renders, so it's 60fps-friendly. By default Framer Motion picks the transition per value type: physical values (`x`, `scale`) animate with a **spring**, others (`opacity`, `color`) with a **tween**.

## Transition & spring configs

```jsx
transition={{ duration: 0.3, ease: "easeOut" }}                 // tween
transition={{ type: "spring", duration: 0.3, bounce: 0 }}      // UI text/state swaps (no overshoot)
transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}    // slight, lively overshoot
transition={{ type: "spring", stiffness: 100, damping: 10, mass: 0.75 }} // physics form
```

Set a default for a whole subtree with `MotionConfig`:

```jsx
<MotionConfig transition={{ type: "spring", duration: 0.5, bounce: 0 }}> … </MotionConfig>
```

Default bounce is 0; add it intentionally (drag release, playful UI). Smaller elements need more bounce to read. "Weird" springs are usually fixed by raising `damping`.

## AnimatePresence (exit animations)

```jsx
<AnimatePresence mode="popLayout" initial={false} custom={direction}>
  <motion.span
    key={state}                         // REQUIRED — no key, no exit
    custom={direction}                  // pass again so the exiting element isn't stale
    initial={{ opacity: 0, y: -25 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: 25 }}
    transition={{ type: "spring", duration: 0.3, bounce: 0 }}
  />
</AnimatePresence>
```

- **A `key` is required** or the component never unmounts and the exit won't fire. If an exit isn't playing, check the key first.
- **`mode="wait"`** — old element fully out before the new one enters (icon swaps, rich state morphs). **`mode="popLayout"`** — exit and enter at once, siblings reflow (crossfades, chip/list removal). **`initial={false}`** skips the mount animation for state swaps.
- **Pass `custom` to both** `AnimatePresence` and the `motion` element — an exiting element's props are otherwise stale, which breaks direction-aware slides.

### Variants (incl. direction-aware)

```jsx
const variants = {
  initial: (direction) => ({ x: `${110 * direction}%`, opacity: 0 }),
  active:  { x: "0%", opacity: 1 },
  exit:    (direction) => ({ x: `${-110 * direction}%`, opacity: 0 }),
};
// <motion.div variants={variants} initial="initial" animate="active" exit="exit" custom={direction} />
```

## Layout & shared-element

- Add **`layout`** to animate any layout/position/size change automatically (even `flex-direction`). Add `layout` to sibling elements that would otherwise jump.
- Give two elements the same **`layoutId`** to morph one into the other across mount/unmount — tab indicators, App-Store card→detail, button→popover, the trash "throw." You can't steer *how* it moves; to add extra motion, animate the **parent** so children follow (`<motion.div animate={{ y: 73 }} transition={{ delay: 0.13 }}>`).
- **Layout animations distort `border-radius`/`box-shadow`** (they use `transform`). Framer Motion corrects the radius **only if it's in pixels** — always use inline `style={{ borderRadius: 12 }}`, never a `rem`/className radius, when animating layout.

## Animating height (auto)

Framer Motion can't animate `auto` → `auto`. Measure the content and animate to it:

```jsx
import useMeasure from "react-use-measure";
const [ref, bounds] = useMeasure();

<motion.div animate={{ height: bounds.height ? bounds.height : null }}>  {/* null → auto on 1st render, avoids shift */}
  <div ref={ref} className="p-6">{content}</div>  {/* ref on an INNER element that carries the padding */}
</motion.div>
```

Do **not** put the `ref` and `animate={{ height }}` on the same element — the outer div would freeze at its animated height and stop reacting. `useMeasure` uses `ResizeObserver` under the hood.

## Motion values & hooks

Motion values update outside React's render cycle → 60fps without re-renders. Prefer them over React state for high-frequency updates (pointer moves).

```jsx
const x = useMotionValue(0);            // <motion.div style={{ x }} />; .set()/.get()
const sx = useSpring(x, { damping: 18 }); // springs toward new values (feels alive)
const scale = useTransform(y, [0, 300], [1, 1.5]);       // map input→output range
const label = useTransform(angle, v => `${Math.round(v)}°`); // function form
const clip = useMotionTemplate`inset(0 ${clipValue}% 0 0)`;  // tagged template — needed for reactive strings
```

- **`useSpring`** for most interactions (a raw `useMotionValue` feels lifeless). **`useMotionValue`** when the value must track a gesture 1:1 (drag-to-dismiss scale).
- Prefer declarative props; use imperative `useAnimate()` (`[scope, animate]`) only to orchestrate many elements across events — target `[data-animate]` selectors, use a `times: [0, 0.4]` array to map keyframes to fractions of the duration, and return `Promise.all(...)` so callers can await. Stop an in-flight animation before restarting to avoid conflicts.

## Gestures

```jsx
<motion.div drag dragConstraints={boxRef} dragMomentum={false} whileTap={{ scale: 0.95 }} />
```

`drag` makes an element draggable (keeps momentum by default — `dragMomentum={false}` to disable); `dragConstraints` bounds it. For a real drawer with momentum, overlay-opacity-tracks-drag, focus trapping, and escape-to-close, use **Vaul** rather than hand-rolling. Prefer **controlled** components (own `open` via `useState` + `open`/`onOpenChange`).

## Accessibility

`useReducedMotion()` branches values (`const closedX = reduce ? 0 : "-100%"`); provide an opacity-only variant set and gate `layout`/`height` (`layout={!reduce}`). App-wide: `<MotionConfig reducedMotion="user">` animates only opacity/background. Keep the real `placeholder` on inputs (screen readers) even when you fake one visually, and `aria-hidden` the fake.

## Component recipes

### Auto-height drawer + crossfade content (Family Drawer)

Outer `motion.div` animates `height: bounds.height`; swap views inside `AnimatePresence mode="popLayout"` so the old content exits while the new enters:

```jsx
<AnimatePresence initial={false} mode="popLayout" custom={view}>
  <motion.div key={view}
    initial={{ opacity: 0, scale: 0.96 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.96 }}
    transition={{ duration }} />
</AnimatePresence>
```

**Height easing** `[0.25, 1, 0.5, 1]` (strong ease-out), duration ~`0.27s`. **Cohesion:** override library defaults so opening and height changes share timing (Vaul overridden from 500ms to 200ms — the drawer should feel like one entity).

**Adaptive opacity duration** — proportional to how much the height changed, so short→short doesn't over-fade:

```js
const MIN = 0.15, MAX = 0.27;
const delta = Math.abs(bounds.height - previousHeightRef.current);
const duration = Math.min(Math.max(delta / 500, MIN), MAX); // recompute in useMemo on [bounds.height]
```

### Morph a button into a popover (feedback popover)

Give the button and popover the same `layoutId="wrapper"`, and the label `layoutId="title"`. Animate `border-radius` via inline pixel `style`. The gray "placeholder" is a separate `aria-hidden` span, not the textarea's real placeholder — an illusion made with `layoutId`.

### Shared-element / App Store card → detail

Give each corresponding pair a matching `layoutId` (`layoutId={`image-${game.title}`}`, plus title, description, button). Separate `AnimatePresence` blocks for the overlay (fast exit `transition:{duration:0.05}`) and the card.

### Dynamic Island morph (advanced)

Springs **with bounce**, hardcoded per transition because smaller views need more bounce (`idle: 0.5`, `timer-ring: 0.35`, `timer-idle: 0.3`). Animate `layout` between **fixed** width/height values for full control; inline pixel `borderRadius` to avoid distortion; `mode="wait"` to morph one rich state to another; slight `blur()` on enter/exit; `tabular-nums` for changing digits. For simultaneous exit-scale that differs by direction, pass per-transition `scale`/`y`/`bounce` via the `custom` prop. Hardcoding a finite set of transitions is fine — "a Dynamic Island on the web has a finite number of states."

### Trash "throw" (shared layout + parent motion)

Grid images share `layoutId`s with stacked images in the bin; since you can't steer shared-layout motion, animate the **parent** so children drop in (`animate={{ y: 73 }}`, delayed). Fade unselected items out fast: `exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.05 } }}`. Blur-in/out (`filter: blur(4px)` ↔ `blur(0px)`) throughout for a soft feel.

### Nav menu (Radix, CSS-driven)

Animate the Radix viewport size with its CSS vars and a transition; use **`ease`** (not `ease-out`) for a large, frequently-triggered menu so it's calm, not aggressive; scale from `0.98` (never 0); direction-aware content via Radix `[data-motion]`. See [css-techniques.md](css-techniques.md) for the `[data-state]` exit pattern.

---

<!-- Companion reference: svg-animation.md -->

# SVG Animation

Recipes for animating SVG (line-drawing, rotation, path morphing, ambient motion). Load from [SKILL.md](SKILL.md) when animating vector art.

## Fundamentals

- SVG is coordinate-based with no document flow — unpositioned elements stack at `(0,0)`.
- **`viewBox="minX minY width height"`** is the camera; it enables responsive scaling and lets you keep animation values consistent at any display size (a hero illustration might use `viewBox="0 0 622 319"`).
- **Path commands:** `M` move (no draw), `L` line, `Z` close. Uppercase = absolute, lowercase = relative. **Always close paths with `Z`** — an unclosed path where start meets end shows an awkward corner.
- **Degenerate shapes don't render at all** — `width="0"`, `r="0"`, or a line whose start equals its end vanish entirely (unlike `opacity:0`/`fill:transparent`, where the shape still exists).
- Put `overflow: visible` on the `<svg>` so overshoot/scale doesn't clip. Nest `<g>` groups to layer independent transforms on one element.

## Line-drawing (self-drawing stroke)

Reveal a stroke as if it's being drawn by animating `stroke-dashoffset`:

1. Set `stroke-dasharray` so the dash equals the full path length and the gap is large (only one dash shows).
2. Offset by the path length to hide it.
3. Animate the offset back to `0` to draw it in.

```css
/* requires pathLength="1" on the path, or these values are real pixels */
path { stroke-dasharray: 1px 1.1px; stroke-dashoffset: 1px; animation: draw 0.6s ease forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
```

- **`pathLength="100"`** on the path normalizes its length so you work in round numbers / percentages and can share values across paths of different real lengths.
- **`animation-fill-mode: forwards` is required** or the shape snaps back to hidden.
- **Stagger** multiple strokes with `animation-delay` (a checkmark waits for its box: `draw 0.4s …; animation-delay: 0.6s`).
- **`stroke-linecap: round` gotcha:** rounded caps extend past the mathematical dash, so make the gap slightly larger than the dash (`1px` dash, `1.1px` gap) or the caps peek through when the line should be hidden.

## Rotation & transform-origin (the SVG trap)

**`transform-origin` in SVG defaults to the viewBox `(0,0)`, and `center` means the center of the viewBox** — not the element. Fix it one of two ways:

```css
/* Preferred: make origin relative to the element's own box (HTML-like) */
.el { transform-box: fill-box; transform-origin: center; }

/* Or: keep viewBox coordinates and rotate around a specific point */
.hand { transform-origin: 50px 50px; } /* clock center of a 100×100 viewBox */
```

For a zero-thickness line's bounding box, `transform-origin: 0% 100%` hits the start point (the zero dimension ignores its percentage).

**In Framer Motion, SVG elements get `transform-box: fill-box` and `transform-origin: 50% 50%` by default, and Motion overrides a `transformOrigin` set in `style` back to `50% 50%`.** Set it in the **`initial`** prop instead:

```jsx
<motion.g initial={{ transformOrigin: "76.3px 69.5px" }} style={{ transformBox: "view-box" }}
          animate={{ rotate: 360 }} transition={{ type: "spring", stiffness: 250, damping: 25, mass: 1.2 }} />
```

Use `transform-box: view-box` + pixel `transformOrigin` to rotate a group around a distant point (e.g. bells around a clock's center).

## Path morphing

Animate a path's `d` between two shapes — only works when both paths share point structure:

```jsx
const progress = useMotionValue(0);
const d = useTransform(progress, [0, 1], [handOpenPath, handClosedPath]);
// <motion.path d={d} />  — animate progress [0, 1, 0] = open → click → open
```

If the two paths differ in structure, use **flubber** to interpolate.

## Shakes & multi-step motion (keyframes)

Reach for keyframes (an array of values) for shakes, pulses, and press feedback — decaying, alternating-sign values:

```jsx
// bell shake — rotate keyframes, large→small, alternating
animate={{ rotate: [0, 20, -15, 12.5, -10, 10, -7.5, 7.5, -5, 5, 0] }}
// press feedback — compress → overshoot → settle
animate={{ transform: ["scale(1)", "scale(0.97)", "scale(1.01)", "scale(1)"] }}
// continuous hover jitter
animate={{ x: ["0px", "-1.5px", "1.75px", "-1.75px", "1.75px", "-1.5px", "0px"] }}
transition={{ ease: "linear", repeat: Infinity, duration: 0.25 }}
```

Put the rotate on a wrapping `<g>`/div so nested decorations shake "for free."

## Ambient "subtle life"

Make idle scenes feel alive with barely-perceptible looping motion, and **use non-syncing durations** so layers never line up (that's what makes it read organic, not mechanical):

```jsx
// float: translateY 0 → 1.5px over 3s;  rotate: 0 → 2deg over 4s
transition={{ ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }}
```

Give idle/attention loops an initial `delay` (~2s) so users discover interactions first, and a `repeatDelay` between plays. Await line/path resets before restarting a loop to avoid conflicts.

## Performance for busy SVG scenes

Many simultaneously-animating SVG elements (especially with filters) can drop frames. Promote only the animated ones — **after** you see jank, not preemptively:

```css
svg [data-animate]      { will-change: transform, opacity, stroke-dashoffset; contain: layout style paint; }
svg .filter-animated    { will-change: transform; transform: translateZ(0); }
```

`contain: layout style paint` isolates an element's rendering so it doesn't repaint siblings; `translateZ(0)` forces a GPU layer for expensive filtered/blur elements. Target `[data-animate]`, not every node — too many GPU layers cost memory.

## Reduced motion

For decorative SVG scenes, reduced motion is **all or nothing** — disable float, rotation, hover, and click so the asset is fully static (keeping the float would falsely imply it's interactive). Gate with `useReducedMotion()` (return identical `initial`/`animate`, or early-return the handlers).
