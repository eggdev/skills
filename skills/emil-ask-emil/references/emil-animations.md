# Interface Animations

Animation in a product interface is feedback, not decoration. The best UI animations go unnoticed — they make the interface feel fast, connected, and physical, then get out of the way. Default to less: a fast, well-eased 200ms transition beats an elaborate 500ms sequence every time. When in doubt, don't animate. When you do animate, be exact — easing and duration are decisions, not defaults you inherit from a snippet.

**Match the project's stack.** Before writing any animation code, check what the project already uses: plain CSS transitions/keyframes, Tailwind, Motion (`motion`/`framer-motion` in package.json), React Spring, or WAAPI. Write animations in that system. Never add an animation library for something CSS transitions can do, and never hand-roll spring physics when Motion is already installed.

## Quick Reference

| Topic | Where |
| --- | --- |
| Modals, drawers, popovers, dropdowns, toasts, tooltips — exact recipes | [patterns.md](patterns.md) |
| Enter/exit + stagger, icon swaps, press feedback, page-load rules | [patterns.md](patterns.md) |
| Springs, performance, interruptibility, easing curve library, debugging | [techniques.md](techniques.md) |

## Decision Framework 1: Should this animate at all?

Ask how often the user will trigger it:

- **100+ times a day** (command menu, keyboard navigation, tab switching in a power tool) → **No animation.** Speed beats smoothness. Raycast doesn't animate its menu for exactly this reason.
- **Keyboard-initiated action** (arrow-key list navigation, shortcuts, focus movement) → **Never animate.** Keyboard users are moving fast; animation makes the UI feel disconnected from their input.
- **Occasional interaction** (opening a modal, a dropdown, a drawer) → Standard animation, under 300ms.
- **Rare or first-time moment** (onboarding, empty state, success celebration) → Can be more elaborate.
- **Marketing page vs. product**: marketing pages may use longer, showier motion; product UI must stay fast and purposeful.

Animate when it adds information: spatial continuity (where did this come from?), state feedback (did my click register?), or connection between cause and effect. If the animation answers no question, cut it.

## Decision Framework 2: Which easing?

1. **Element entering or exiting the screen** (modal, dropdown, toast, tooltip) → `ease-out`. The fast start reads as instant response to the user's action.
2. **Element already on screen moving or resizing** (reordering, layout shift, slider) → `ease-in-out`. Natural accelerate-then-brake motion.
3. **Hover / color / shadow change** → `ease` (or a soft ease-out), 150ms.
4. **Constant-speed motion only** (marquee, spinner, progress-as-time) → `linear`.
5. **`ease-in` alone → almost never.** The slow start delays feedback and feels sluggish. Its only legitimate use is as the exit half of a pairing: a subtle exit of 150ms or less with `ease-in` while the enter uses `ease-out`. Never on an entrance, hover, or press.

Built-in CSS keywords are weak. Prefer custom curves — a good default for enters is `cubic-bezier(0.32, 0.72, 0, 1)`; the full weak-to-strong curve library is in [techniques.md](techniques.md).

Use a **spring** instead of a curve when motion is gesture-driven or interruptible (drag-to-dismiss, sheets, anything that follows a finger). Springs preserve velocity when interrupted; CSS keyframes restart from zero. Default spring: `{ type: "spring", visualDuration: 0.5, bounce: 0 }`. Use `visualDuration` here, not `duration`: a `duration` spring starts from rest and ignores the release velocity. Add bounce (0.1–0.3, never more) only for playful, physical interactions.

## Decision Framework 3: What duration?

| What | Duration |
| --- | --- |
| Hover, press, color/shadow changes | 100–150ms |
| Tooltips, dropdowns, popovers | 150–250ms |
| Modals, drawers, toasts | 200–300ms |
| Page-level transitions | 300–400ms |

Rules of thumb:

- **Product UI tweens stay within 100–300ms.** Page-level transitions (300–400ms) are the one exception. Gesture springs are judged by how fast they settle, not by a ms cap. If it feels slow, it is slow — cut duration before anything else.
- **Exits run ~20–30% faster than enters** (e.g. enter 250ms, exit 180ms). The user has already decided to leave; don't make them wait.
- **Bigger elements and longer travel get more time**; a full-screen sheet needs more than a tooltip.
- Perceived speed matters as much as real speed — a snappy 180ms dropdown makes the whole app feel faster.

## Core Principles

1. **Animate only `transform` and `opacity`.** They run on the GPU and skip layout/paint. Never animate `width`, `height`, `margin`, `padding`, `top/left`, or box-shadow spread directly — animate `transform: scale/translate` and cross-fade instead. This rule is about movement and size: short color, background, and shadow transitions on hover or press are fine. Keep `filter: blur()` under 20px (expensive, worst on Safari).

2. **Interactive state gets CSS transitions; one-shots get keyframes.** Transitions retarget smoothly when the user reverses mid-animation (open → close while still opening); keyframes restart and look broken. Reserve `@keyframes` for enter sequences and loaders that always run to completion.

   ```css
   .drawer { transform: translateX(-100%); transition: transform 250ms cubic-bezier(0.32, 0.72, 0, 1); }
   .drawer[data-open] { transform: translateX(0); }
   ```

3. **Never enter from `scale(0)`.** Elements should always have a visible shape — start at `scale(0.95)` (or `0.97` for small elements) with `opacity: 0`, and settle to `scale(1)`, `opacity: 1`.

4. **Make scaling origin-aware.** Popovers, dropdowns, and tooltips must scale from their trigger, not from center. Set `transform-origin` to the trigger side — Radix and Base UI expose it as a CSS variable:

   ```css
   .popover { transform-origin: var(--radix-popper-transform-origin, var(--transform-origin, top)); }
   ```

5. **Paired elements share timing.** Modal + overlay, drawer + backdrop, tooltip + arrow — if they move as a unit, give them identical duration and easing. Mismatched timing reads as broken.

6. **Press feedback: `scale(0.97)` on `:active`.** Use a CSS transition (150ms, ease-out) so releasing mid-press smoothly returns. Never go below `0.95` — it looks exaggerated. Not every button needs it; skip it on high-frequency controls.

   ```css
   .pressable { transition: scale 150ms ease-out; }
   .pressable:active { scale: 0.97; }
   ```

7. **Exits are quieter than enters.** The user's attention is already on the next thing. Fade out with a small directional nudge (`translateY(-12px)`, opacity 0, ~150ms ease-out; `ease-in` is fine for an exit this short and subtle) — not a dramatic full-height slide, and not an instant `display: none` that severs spatial context.

8. **Don't animate initial page load state.** Anything that's simply sitting in its resting position when the page appears has no reason to play an entrance — save the motion for state changes the user causes afterward. In Motion, set `initial={false}` on the `AnimatePresence` wrapper for toggles/tabs/icon swaps (but not on genuinely first-run entrances like a staggered hero, where it would skip the whole thing).

9. **Respect `prefers-reduced-motion` — always.** Every animation you add gets a reduced-motion path. Remove the movement (translate, scale, rotate, parallax, autoplaying loops) and keep opacity and color transitions at 200ms or less, so state changes still register. Never a blanket `* { animation: none }`, and never a base state of `opacity: 0` that only the animation clears:

   ```css
   @media (prefers-reduced-motion: reduce) {
     /* swap the movement out by name, whatever drives it */
     @keyframes fade-in { from { opacity: 0; } }
     .modal { animation-name: fade-in; transition-property: opacity; }
   }
   ```

   In Motion, wrap the app in `<MotionConfig reducedMotion="user">` (it drops transform and layout animations and keeps opacity and color), or gate the movement values with `useReducedMotion()`.

10. **Gate hover animations to real hover devices.** Touch devices fire hover on tap. Wrap hover motion in `@media (hover: hover) and (pointer: fine)` (Tailwind v4's `hover:` does this automatically).

11. **Disable transitions during theme switches.** Toggling dark mode should not fire every color transition on the page — temporarily disable transitions when swapping themes.

## Common Mistakes

| Smell | Fix |
| --- | --- |
| `transition: all 400ms ease-in` | Name the properties, 200ms, `ease-out` |
| Enter from `scale(0)` or `translateY(100vh)` | `scale(0.95)` + `opacity: 0`, small travel |
| Animating `height`/`width`/`margin` | `transform` + `opacity`; grid-rows or clip tricks for expansion |
| Popover scales from center | `transform-origin` from the trigger |
| Modal and overlay use different durations | Identical duration + easing for paired elements |
| Keyframe animation on an open/close toggle | CSS transition (interruptible) |
| Animating arrow-key navigation / keyboard actions | No animation on keyboard-initiated changes |
| Exit animation longer or louder than enter | Exit ~20–30% faster, subtler |
| Element flickers on hover | Animate a child element so the hover area stays still |
| Shaky 1px jitter at animation start/end | `will-change: transform` on the animated element |
| Sequential tooltips each wait for a delay | First tooltip delays; siblings open instantly |
| No reduced-motion handling | Add the media query / `useReducedMotion()` the moment you add motion |
| New dependency for a simple fade | Use the project's existing stack |

## Review checklist

When reviewing existing animation code, check in order: (1) should this animate at all (frequency)? (2) transform/opacity only? (3) easing matches the enter/move/hover rule? (4) duration within 300ms (400ms for page transitions) with faster exit? (5) interruptible? (6) origin-aware? (7) reduced-motion path exists? Report findings as a Before/After markdown table.

---

<!-- Companion reference: patterns.md -->

# UI Animation Patterns

Exact recipes for the common interface components. All values assume the defaults from SKILL.md: `ease-out` for enter/exit, exits faster than enters, transform/opacity only, and a `prefers-reduced-motion` path for everything. Adapt the syntax to the project's stack (CSS, Tailwind, Motion) — keep the values.

## Modal / Dialog

Enter: fade + slight scale-up from `0.95`–`0.97`, 200–250ms ease-out. Exit: same but faster (~150–180ms). Overlay fades with **identical duration and easing** — they move as one unit.

```css
.overlay {
  opacity: 0;
  transition: opacity 200ms cubic-bezier(0.32, 0.72, 0, 1);
}
.modal {
  opacity: 0;
  transform: scale(0.97);
  transition:
    opacity 200ms cubic-bezier(0.32, 0.72, 0, 1),
    transform 200ms cubic-bezier(0.32, 0.72, 0, 1);
}
.overlay[data-open] { opacity: 1; }
.modal[data-open] { opacity: 1; transform: scale(1); }
```

Avoid: sliding modals in from off-screen, scaling from 0, bounce on a dialog (it's an interruption, not a toy).

## Drawer / Sheet

Slides from its edge with a translate transition (interruptible — users close drawers mid-open). 250–300ms ease-out enter, faster exit. Backdrop fades with the same timing.

```css
.drawer {
  transform: translateX(100%);
  transition: transform 300ms cubic-bezier(0.32, 0.72, 0, 1);
}
.drawer[data-open] { transform: translateX(0); }
```

If the drawer is draggable (mobile sheet), use a spring so release velocity carries into the animation: `{ type: "spring", visualDuration: 0.5, bounce: 0 }` (a `duration` spring starts from rest and ignores that velocity). For drag-to-dismiss, close past 25% of the sheet's height **or** on a fast flick: 0.4 px/ms measured as a gesture average (`swipeAmount / timeTaken`, as Vaul does), or 500 px/s measured at release (Motion's `info.velocity`). Never mix the two units; see `/emil-interaction-details` for the full drag rules.

## Popover / Dropdown Menu

Fade + scale from `0.95`, 150–200ms ease-out, **origin-aware**: scale from the trigger, not the center.

```css
.dropdown {
  transform-origin: var(--radix-dropdown-menu-content-transform-origin);
  /* Base UI: var(--transform-origin) */
  opacity: 0;
  transform: scale(0.95);
  transition: opacity 150ms ease-out, transform 150ms ease-out;
}
.dropdown[data-open] { opacity: 1; transform: scale(1); }
```

A small directional nudge (`translateY(-4px)` → `0` when opening downward) adds polish. Keyboard navigation *inside* the menu gets no animation — highlight moves instantly.

## Tooltip

Fast and subtle: fade + `scale(0.97)`, ~125ms ease-out, origin-aware. The critical detail is the **instant-group behavior**: the first tooltip gets a hover delay and animation; while one is open, sibling tooltips appear instantly with no delay and no animation.

```css
.tooltip {
  transform-origin: var(--transform-origin);
  transition: transform 125ms ease-out, opacity 125ms ease-out;
}
.tooltip[data-starting-style],
.tooltip[data-ending-style] { opacity: 0; transform: scale(0.97); }
.tooltip[data-instant] { transition-duration: 0ms; }
```

Base UI marks it with `[data-instant]`; Radix with `[data-state="instant-open"]`. Both only skip the delay between tooltips that share one provider: see `/emil-interaction-details`.

## Toast

Enters with translate + fade from its screen edge (bottom edge → `translateY(16px)` → `0`), 200–250ms ease-out. Exit: fade + small translate toward the edge, faster. When stacking, move existing toasts with `transform` (never re-layout), same easing, and use a spring if toasts are swipeable-to-dismiss.

## Entrances: Split, Then Stagger

For page/section entrances, never move one monolithic wrapper. Carve the content into meaningful pieces — heading, supporting copy, call to action — and offset each by roughly 100ms (a hero of up to four blocks). The softest layered enter pairs a fade with a short upward travel (`translateY(8px)` → 0) while a light `blur(2px)` melts away. Lists and per-word hero headlines go finer-grained: 30–50ms per item, with the whole sequence done within 400ms.

```tsx
// Motion
const list = { show: { transition: { staggerChildren: 0.1 } } };
const piece = {
  hide: { opacity: 0, filter: "blur(2px)", y: 8 },
  show: { opacity: 1, filter: "blur(0px)", y: 0 },
};

<motion.section variants={list} initial="hide" animate="show">
  {sections.map((s) => (
    <motion.div key={s.id} variants={piece}>{s.content}</motion.div>
  ))}
</motion.section>
```

```css
/* CSS-only — set --n per child (0, 1, 2…) in markup.
   The hidden state lives in the keyframe's `from` (held during the delay by
   `backwards`), so the content is visible if the animation never runs. */
.entrance > * {
  animation: rise-in 350ms ease-out backwards;
  animation-delay: calc(var(--n, 0) * 100ms);
}
@keyframes rise-in {
  from { opacity: 0; translate: 0 8px; filter: blur(2px); }
}
@keyframes fade-in {
  from { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .entrance > * { animation: fade-in 200ms ease-out backwards; }
}
```

## Exit Animations

An exit deserves less emphasis than an enter — by the time something leaves, attention has already moved elsewhere.

- Nudge a fixed few pixels (`translateY(-8px)` or so), never the element's own height.
- A hint of direction tells the eye where the thing went; a pure fade loses that.
- Run it shorter: ~150ms out against ~250–300ms in.
- Don't cut straight to `display: none` — instant disappearance severs spatial context.

```tsx
<motion.div exit={{ opacity: 0, y: -8, filter: "blur(2px)",
  transition: { duration: 0.14, ease: "easeIn" } }} />
```

Reserve a full off-screen slide (`x: "-100%"`) for moments where the destination itself is the information — a swiped-away list card, a closing drawer.

## Contextual Icon Swaps

Icons that change with state (play → pause, like → liked, copy → check) deserve a real cross-fade, not a visibility toggle. The recipe: shrink deep, fade, add a whisper of blur, and drive it with a bounce-free spring.

- `scale`: `0.3` → `1` — a deep scale-down reads as a swap; a timid one (0.8, 0.9) reads as a glitch
- `opacity`: fades `0` → `1` alongside the scale
- `filter`: `blur(3px)` sharpening to `blur(0px)`
- spring: `{ type: "spring", duration: 0.35, bounce: 0 }` — keep bounce at zero, icons aren't toys

```tsx
<AnimatePresence mode="popLayout" initial={false}>
  <motion.span key={copied ? "check" : "copy"}
    initial={{ scale: 0.3, opacity: 0, filter: "blur(3px)" }}
    animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
    exit={{ scale: 0.3, opacity: 0, filter: "blur(3px)" }}
    transition={{ type: "spring", duration: 0.35, bounce: 0 }}>
    {copied ? <CheckIcon /> : <CopyIcon />}
  </motion.span>
</AnimatePresence>
```

Without Motion: render **both icons at once**, layering one absolutely over the other, and swap classes to cross-fade — nothing ever unmounts, so the reverse direction animates just as well. A firm ease-out such as `cubic-bezier(0.25, 0.1, 0, 1)` over ~300ms stands in for the spring. The icon left in normal flow determines the component's size.

Good candidates: actions revealed on hover, state toggles, icons inside contextual toolbars, loading → success indicators. Poor candidates: permanent navigation icons, purely decorative marks, anything always on screen, text labels.

## Press Feedback (Scale on Press)

`scale(0.97)` on `:active`, animated with a ~150ms ease-out CSS transition so a release mid-press glides back instead of snapping. Going under `0.95` starts to look cartoonish.

```tsx
<button type="button" className="active:scale-[0.97] transition-[scale] duration-150 ease-out">
```

Not every button needs it — dense or high-frequency UI can skip it. Bake an opt-out into your Button component, e.g. a `still` prop:

```tsx
function Button({ still = false, className, ...rest }) {
  const classes = cn(
    "transition-[scale] duration-150 ease-out",
    !still && "active:not-disabled:scale-[0.97]",
    className,
  );
  return <button type="button" className={classes} {...rest} />;
}
```

## Don't Animate on Page Load

If a component is showing its resting state when the page first paints, it must not play an entrance — reserve enter animations for state changes the user causes afterward. In Motion, `initial={false}` on `AnimatePresence` handles this for icon swaps, toggles, tabs, and segmented controls.

Exception: components whose whole point is a first-run entrance (staggered hero, loading state) rely on their `initial` prop — there, `initial={false}` would wipe out the whole entrance. After applying it, hard-refresh the page and confirm nothing that should animate went static.

## AnimatePresence Grouping

When an exiting element sits in a group (list items, toasts, tags), use `mode="popLayout"` so siblings slide into place while the exit plays, instead of waiting for it.

## Looping Animations

Pause looping animations (spinners, shimmer, marquees) when off-screen — `IntersectionObserver` or `animation-play-state: paused` — to save CPU/battery.

---

<!-- Companion reference: techniques.md -->

# Animation Techniques Reference

Deeper material behind the SKILL.md rules: the easing curve library, spring configuration, interruptibility, performance, and debugging fixes.

## Easing Curve Library

Built-in CSS keywords (`ease-out`, `ease-in-out`) are usually too weak to feel intentional. Use custom curves, sorted weak → strong. Stronger curves feel snappier and more designed; start around cubic/quart and adjust by eye.

```css
/* ease-out — enters, exits, user-initiated UI */
--ease-out-quad:  cubic-bezier(0.25, 0.46, 0.45, 0.94);
--ease-out-cubic: cubic-bezier(0.215, 0.61, 0.355, 1);
--ease-out-quart: cubic-bezier(0.165, 0.84, 0.44, 1);
--ease-out-quint: cubic-bezier(0.23, 1, 0.32, 1);
--ease-out-expo:  cubic-bezier(0.19, 1, 0.22, 1);
--ease-out-circ:  cubic-bezier(0.075, 0.82, 0.165, 1);

/* ease-in-out — elements moving/morphing on screen */
--ease-in-out-quad:  cubic-bezier(0.455, 0.03, 0.515, 0.955);
--ease-in-out-cubic: cubic-bezier(0.645, 0.045, 0.355, 1);
--ease-in-out-quart: cubic-bezier(0.77, 0, 0.175, 1);
--ease-in-out-quint: cubic-bezier(0.86, 0, 0.07, 1);
--ease-in-out-expo:  cubic-bezier(1, 0, 0, 1);
--ease-in-out-circ:  cubic-bezier(0.785, 0.135, 0.15, 0.86);
```

Why ease-out works for enters: the fast start delivers immediate visual feedback — the element "jumps" toward its destination, then settles. Ease-in inverts that and back-loads the movement, which is why the same duration feels slower and sluggish.

`linear` is only for constant-rate motion: marquees, tickers, and time visualization (a hold-to-delete progress ring should be linear because it *is* time).

## Springs

Springs have no fixed duration — they simulate physics, which makes them feel alive and lets them preserve velocity when interrupted.

**When to use a spring instead of a curve:**

- Drag interactions with momentum (sheets, swipe-to-dismiss, sliders)
- Gestures the user can interrupt mid-motion
- Elements meant to feel physical/alive (Dynamic Island-style morphs)
- Playful, organic interfaces

**Configuration — prefer the duration + bounce API** (Apple's approach; far easier to reason about than mass/stiffness/damping). For anything gesture-driven, use `visualDuration`: a `duration` spring starts from rest and ignores the release velocity. Fixed-time transitions can keep `duration`.

```js
{ type: "spring", visualDuration: 0.5, bounce: 0.2 }
// vs the physics API you rarely need:
{ type: "spring", mass: 1, stiffness: 100, damping: 10 }
```

**Bounce rules:** default to `bounce: 0` in product UI. Add bounce only for playful, physical interactions (drag-to-dismiss release, a toy-like toggle) and keep it subtle: 0.1–0.3, never more.

**Interruptibility is the killer feature:** when a gesture reverses mid-flight, a spring carries the current velocity into the new animation. A CSS keyframe animation restarts from zero and looks broken. If the interaction is gesture-driven, that alone justifies a spring.

## Interruptibility: Transitions vs. Keyframes

A transition interpolates from wherever the element currently is toward its newest target — interrupt it and it retargets from the live position, taking only as long as the remaining distance needs. A keyframe animation plays a fixed timeline from frame one; interrupt it and it snaps back to the start and replays. That's why interactive, reversible state (hover, open/close, toggles) belongs to transitions, while fire-and-forget sequences (entrances, loaders) belong to keyframes.

```css
/* Interruptible — hitting close mid-open reverses from the current position */
.side-panel { transform: translateX(100%); transition: transform 240ms ease-out; }
.side-panel[data-open] { transform: translateX(0); }

/* Not interruptible — closing mid-open replays or jumps */
.side-panel[data-open] { animation: panel-in 240ms ease-out forwards; }
```

Rule: anything the user can toggle gets a transition. Keyframes only for sequences that always run to completion.

## Performance

**The golden rule: animate only `transform` and `opacity`.** They composite on the GPU and skip layout and paint entirely. (Short color, background, and shadow transitions on hover or press are the exception: they repaint on every frame of the transition but skip layout, so keep them short and on small elements.)

Never animate:

- `width`, `height`, `padding`, `margin`, `top/left` — trigger layout for the whole subtree
- `filter: blur()` above 20px — expensive, especially Safari
- CSS custom properties consumed deep in a component tree — invalidates broadly

**Fix jitter with `will-change`:** elements can shift ~1px at the start/end of transform animations due to the CPU↔GPU rendering handoff. `will-change: transform` keeps the element on the GPU throughout. Apply it to elements that animate, not globally.

**React-specific:**

- Never drive per-frame animation through React state — a re-render per frame drops frames. Animate outside the render cycle: refs + direct style writes, WAAPI, or a library's animation loop.
- Motion: current versions hardware-accelerate both independent transforms (`x`, `y`, `scale`) and the `transform` string, so use whichever reads better. Animating a CSS variable is never accelerated. Older `framer-motion` only accelerated the full `transform` string: check the installed version and profile before relying on `x`/`y` while the main thread is busy.

**CSS vs. JS engines:**

- CSS transitions/animations of `transform` and `opacity` (usually `filter` and `clip-path` too) run on the compositor, off the main thread — smoother under load. Other properties still tick on the main thread. Use CSS for simple, predetermined state changes.
- JS-driven animation (values that follow a gesture, layout animations, React Spring, anything Motion computes per frame) ticks on `requestAnimationFrame` on the main thread — required for dynamic values, springs, and gesture-driven motion. Motion hands plain `transform`/`opacity` animations to WAAPI where it can (see above).
- Pick the simplest tool that supports the interaction; don't pay for a JS animation loop to fade a tooltip.

## Reduced Motion

Every animated element needs its own reduced-motion handling — this is part of shipping the animation, not a follow-up.

```css
.modal { animation: modal-in 200ms ease-out; }
@keyframes modal-in { from { opacity: 0; scale: 0.97; } }
@keyframes fade-in { from { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .modal { animation-name: fade-in; }   /* same timing, no movement; no !important */
}
```

- Remove the **movement**: translate, scale, rotate, parallax, autoplaying loops. Keep opacity and color transitions (200ms or less) so state changes still register. Never a blanket `* { animation: none }`.
- Content must always end up visible: put the hidden state in the keyframe's `from`, not in a base `opacity: 0` that only the animation clears.
- Replace autoplaying video with a play button.
- Motion: `<MotionConfig reducedMotion="user">` drops transform and layout animations and keeps opacity and color. For a single element, gate the movement with `useReducedMotion()`:

```tsx
const reduce = useReducedMotion();
<motion.div initial={{ opacity: 0, y: reduce ? 0 : 20 }} animate={{ opacity: 1, y: 0 }} />
```

## Debugging & Polish Fixes

| Symptom | Fix |
| --- | --- |
| Animation feels off, can't say why | Screen-record it and scrub frame by frame — details invisible at full speed show up |
| Shaky/jittery start or end | `will-change: transform` |
| Hover state flickers | The hover moved the element out from under the cursor — animate a child, keep the parent's hover area static |
| Transition between two states looks disconnected | Add a subtle `blur(2px)` during the transition to bridge the states (keep well under 20px) |
| Hover animations firing on phones | Wrap in `@media (hover: hover) and (pointer: fine)` |
| Everything transitions when theme toggles | Temporarily disable transitions during the theme swap |
| Small icon buttons hard to hit | Expand the hit area to a 44px minimum with an absolutely-positioned pseudo-element — don't scale the visual |
| Sequential tooltips feel sluggish | Delay + animate only the first; siblings open instantly (`data-instant`) |
| Spinner feels slow even though load time is fixed | Spin it faster — perceived speed is real UX |

### Hover flicker fix

```html
<div class="card"><div class="card-inner">…</div></div>
```

```css
.card-inner { transition: transform 200ms ease; }
.card:hover .card-inner { transform: translateY(-20%); } /* parent hover area never moves */
```

### 44px hit area

```css
.icon-button { position: relative; }
.icon-button::after {
  content: "";
  position: absolute;
  width: max(100%, 44px);
  height: max(100%, 44px);
  top: 50%;
  left: 50%;
  translate: -50% -50%;
}
```

## Final Calibration

Don't ship an animation in the same sitting you wrote it. Come back with fresh eyes — the best motion is refined over days, not hours. And use your own product daily: the animations that become annoying through repetition are the ones to remove. Details that go unnoticed are the goal; users should finish their task, not admire the transition.
