# Interaction Details

An interface can look finished in a screenshot and still feel wrong in the hand. The difference lives in time and distance: how long a tooltip waits, what a slider does when you keep pulling, whether a fast flick counts, whether a toast waits for you while you read it. None of it shows up in a static review, and the default an agent reaches for is the simplest behavior that technically works: no delay, a hard stop, a fixed threshold, a timer that never waits.

This skill is the behavior layer. Easing curves and durations belong to `/emil-animate`; focus, tap targets, and screen readers to `/emil-touch-and-accessibility`. When a detail here involves motion, it says what should happen and when, and the animation skill says how it moves.

## Before writing code

1. **Find the primitive.** Check what the project already uses: Radix, Base UI, React Aria, Vaul, Sonner, Motion. Most details below are a prop on a component you already have (`skipDelayDuration`, `closeThreshold`, `dragConstraints`). Use the prop instead of rebuilding it. Asked to fix hand-written code, fix it in place and name the library in your report; don't migrate unasked.
2. **Find where the library's defaults are wrong.** They exist so the component works, not so it feels right: Radix tooltips wait 700ms, shadcn's `Tooltip` gives every tooltip its own provider with no delay, a native `<input type="range">` stops dead at its end.
3. **Read the rest of the file you're in.** Match how the codebase already handles pointer events, timers, and motion values.

## The walk

Run every interactive element through these six questions, in this order. Each "yes" points at a section below. Most elements trigger two or three; an element that triggers none needs nothing from this skill.

```
1. Can it fire by accident?            (a pointer passing over, a scroll that starts on a button, a tap that wobbles)
   └── Yes → add intent: a delay or a distance it must clear first.             → Intent
2. Will people do it many times in a row? (sweeping a toolbar, arrowing a menu, holding a stepper, a shortcut)
   └── Yes → the second time skips what the first one needed.                    → Repetition
3. Can they push past the end?          (a slider at max, a sheet fully open, a list at its top)
   └── Yes → it gives with tension and comes back. Never a hard stop.           → Limits
4. Does how fast they move mean something? (a flick, a throw, a quick swipe)
   └── Yes → decide on distance OR velocity, never distance alone.              → Speed
5. Does the pointer cross gaps on the way? (toolbar buttons, a menu to its submenu, a trigger to its hover card)
   └── Yes → close the gaps, so moving between parts never counts as leaving.   → Paths
6. Can they look away or change their mind? (a toast while they read, a press they drag off, a tab switch)
   └── Yes → wait for them, and let them back out.                              → Patience
```

## Intent

Things that react to the pointer just passing by feel jumpy. Things that react to everything feel broken: a scroll that turns into a close, a tap that turns into a drag.

- **Tooltips wait 500ms the first time.** Less and every label flashes as the pointer crosses the page; more and asking for one feels like a stall.
- **Decorative hover effects wait ~100ms**, and their hover-out only runs if their hover-in did. A cursor crossing the page shouldn't leave half-played animations behind it.
- **A drag starts after the pointer clears a threshold on the drag axis**: 10px on touch, 2px with a mouse, ~6px on a surface full of buttons. Below it, it's still a tap, so buttons inside a draggable keep their clicks.
- **A drag never starts from a text selection or from a child with a gesture of its own** (an input, a slider). Buttons can start one; their click is swallowed if it became a drag. A sheet with scrolling content also refuses one while that content is scrolled, or within 100ms of it reaching the top, so a fast scroll can't close it. The full order of checks is in [dragging.md](dragging.md).
- **Show the press on `pointerdown`, act on release.** The press state (`:active`, see `/emil-animate` for the scale) answers the touch immediately; the action waits for `click`, because pressing, then sliding off, is how people cancel. Menus and selects are the exception: with a mouse they open on `pointerdown`, so press-drag-release picks an item in one motion. That needs guards (the opening press's release picks nothing, touch opens on `click`), all in [menus-and-popovers.md](menus-and-popovers.md).
- **A scroll cancels a press.** Anything pressed inside a scroller drops its pressed state and doesn't fire once the scroller moves. On touch, rows in a scrolling list wait ~100ms before showing pressed, so a thumb scrolling the list doesn't light up every row it crosses ([presses-and-keys.md](presses-and-keys.md)).
- **Whatever opens on hover waits for as long as an accidental open would cost**: submenu 100ms, navigation menu 200ms, tooltip 500ms, hover card 600ms with the pointer at rest. The reasons, and the close delays, are in [menus-and-popovers.md](menus-and-popovers.md).
- **Hover comes from a mouse that moved.** CSS hover sits behind `@media (hover: hover) and (pointer: fine)`. A hover handler in JavaScript checks `e.pointerType === "mouse"` and ignores mouse events for 50ms after a touch `pointerup`: iOS fires an emulated `pointerenter` with `pointerType: "mouse"` after every tap, so the type check alone doesn't catch it. And content scrolled under a still cursor doesn't open hover UI: a scrolled grid shouldn't lift every card it passes.
- **A long press is 500ms and survives 10px of wobble.** When it fires, the release doesn't also click. A quick press still does the default action at once ([presses-and-keys.md](presses-and-keys.md)).
- **On touch, a surface can scroll or take a gesture, not both.** A canvas, a map, a playground of draggable things inside a scrolling page: the first tap engages it and locks page scroll; tapping outside releases it. Otherwise every scroll that starts on it becomes a drag.

## Repetition

The first time costs a delay; the second time shouldn't. And anything people do hundreds of times a day can't make them wait for its animation.

- **Once one tooltip in a group is open, the rest open instantly, with no animation**, until 300ms after the last one closes. This needs one shared provider around the group: see [hover-and-timers.md](hover-and-timers.md) for Radix, Base UI, and the shadcn trap that breaks it.
- **Keyboard-driven changes don't animate.** A command menu opened with ⌘K, a highlight moving with the arrow keys, a list reordered by shortcut: show the result on the next frame. The user's hands are already ahead of the animation.
- **Hover highlights in menus and lists are instant.** A background that eases in trails the cursor one item behind.
- **Frequency decides how a write confirms.** In a tool used all day, update optimistically: a pending state on every change is friction. On a rare, consequential write (a contact form, a payment, a settings save), show the pending state so the user trusts it went through: the button disables at once, and the spinner appears after 150ms and stays at least 300ms, so it never blinks.
- **Holding means "again".** A stepper held down steps once, waits 400ms, then repeats every 60ms; Shift+arrow steps by 10. Key auto-repeat (`e.repeat`) drives things that step and is ignored by things that open, toggle, or submit. Double-clicks and trackpad swipes are repetition too: [presses-and-keys.md](presses-and-keys.md).
- **Typing jumps to an item.** Menus, selects, and lists match typed characters as one search that resets 1000ms after the last key; the same letter typed again cycles through the items that start with it ([menus-and-popovers.md](menus-and-popovers.md)).
- **A shortcut that triggers a button also shows the button pressed.** A keyboard shortcut never puts the button it triggers into `:active` (only Space held on a focused button does), so set a `data-pressed` attribute for ~150ms (the length of the press transition). Use an attribute, not a class: a React re-render rewrites `className` and wipes it a frame in.

## Limits

When a drag reaches the end of what it can do, the element keeps following the pointer, each pixel a little less than the last, and springs back on release. Things in the real world don't stop dead, they slow down first. A hard stop also breaks the one rule of a drag: the element is the pointer. With a hard stop the cursor carries on and leaves the thing it was holding behind.

```
Is the direction allowed at all?
├── No (a toast swiped up, a sheet pulled above its top)
│   → capped tension: it gives, but never more than ~20px.
└── Yes, it's the end of the range (a slider at 100%, a list at its first item)
    → iOS rubber band: follows at 0.55 at first, less with every pixel.
```

```ts
// iOS rubber band. `dimension` is the size of what's being dragged.
// Works in both directions: `over` is negative past the start.
const rubberBand = (over: number, dimension: number) =>
  Math.sign(over) *
  (1 - 1 / ((Math.abs(over) * 0.55) / dimension + 1)) *
  dimension;

// Capped (Sonner): 10px → 5, 50px → 12.5, never past `limit`.
const capped = (delta: number, limit = 20) =>
  delta / (1.5 + Math.abs(delta) / limit);
```

- **Motion's `dragElastic` is not tension.** It's a constant ratio: 0.2 moves the element 20% of every pixel, forever. For tension, apply a curve above in the drag handler.
- **A slider stretches.** Past 100% the track grows along the drag (iOS rubber band, with the track's width as the dimension) and thins across it, `scaleY = 1 - 0.3 * min(1, stretch / 40px)`, then springs back on release. The value stays at 100%.
- **A stretch never opens a gap.** A sheet pulled up shows the page under its bottom edge: extend its background with a `::after` 200% past the edge.
- **The return is a spring,** ~500ms with no bounce, the way iOS settles a rubber band. Clamp anything derived from the stretch at 0, so the track never ends up thicker than at rest.
- **Dragging toward the edge of a scroller scrolls it.** A reorder or a selection that reaches the outer 20% of its container scrolls, faster the closer it gets to the edge. A drag that can't reach past what's visible has a limit the user can't see.

## Speed

Distance alone ignores how people actually dismiss things: a quick, short flick. A sheet that only closes past 50% of its height makes them drag further than they meant to, then snaps back anyway.

- **Release decides on distance OR velocity**, and checks the direction is allowed before velocity counts.

| Dragged | Distance | Velocity |
| --- | --- | --- |
| Toast | 45px | 0.11 px/ms, gesture average (Sonner) |
| Sheet / drawer | 25% of its height | 0.4 px/ms gesture average (Vaul), or 500 px/s release velocity (Motion's `info.velocity`) |

- **A threshold only works with the method it was tuned on.** Sonner and Vaul divide total distance by total time; Motion's `info.velocity` is the speed at release, several times higher for the same flick. Never pair a release velocity with a gesture-average number. Snap points have their own rules in [dragging.md](dragging.md).
- **A pointer that sat still for ~90ms before release placed it; it didn't throw it.** Skip the velocity check and decide on distance.
- **The finish is a spring seeded with the release velocity,** so the element leaves at the speed it was moving, from where the finger left it. Where the throw lands in view (a sheet thrown to a snap point, a panel thrown to a corner, a dragged card settling back into its slot), a subtle bounce (≤ 0.2) shows the force the drag put in; the same element moved by a button gets none.
- **A snap-back is fast**: ~300ms, no bounce. A slow one reads as the UI arguing.
- **Changing their mind cancels the throw.** A swipe pulled back 10px from the furthest point it reached returns to rest, even past the distance threshold.
- **Motion's `dragMomentum` is on by default** and coasts to 0.8 × the release velocity. Anything that should land somewhere specific (a corner, a slot, a snap point) turns it off and picks the target itself.

Full release tree, throw projection, and the pointer lifecycle around it in [dragging.md](dragging.md).

## Paths

The pointer travels between parts of one interaction. If any point on that path counts as "outside", the interaction collapses halfway.

- **The hover target never moves.** If hovering a card lifts or scales it, the card slides out from under the pointer, hover ends, it drops back, hover starts: a flicker. Listen for hover on a parent that stays put, and animate a child.
- **Toolbar hit areas touch.** Space buttons with padding inside the hit area, not margins between them, or every crossing closes and reopens the tooltip.
- **Submenus keep a safe triangle** between the pointer and the submenu, so the diagonal route there doesn't cross into another item and close it. It engages only while the pointer heads toward the submenu; a flat grace timer makes every ordinary move in the parent menu lag.
- **Content the pointer moves into gets a close delay; a label doesn't.** A hover card waits ~300ms on leave so the trip across the gap doesn't close it. A tooltip closes at once.
- **Hover-held groups fill their gaps.** A stack of toasts, a trigger and its hover card: pseudo-elements cover the space between parts. An item animating out keeps its hit area until it's gone.

## Patience

The user's attention is elsewhere more often than the UI assumes. Anything on a timer waits for them, and any action in progress can be abandoned.

- **Presentation timers pause on hover, on press, on focus inside, and when the tab is hidden,** then resume from what was left, not from the start. A toast that expires while they read it, or in a tab they weren't looking at, was never seen. Track the reasons, since they overlap ([hover-and-timers.md](hover-and-timers.md)). Real deadlines, like a session expiry, never pause.
- **Pressing and dragging off a button cancels it; dragging back on re-arms it.** That's why buttons act on `click`, not `pointerdown`. Releasing back over the button still fires, as native buttons do.
- **A press that started inside never dismisses, wherever it ends.** Selecting text in a popover and letting go past its edge doesn't close it. On touch, an outside press dismisses on `click`, not `pointerdown`: a scroll that starts outside fires no click.
- **Hold-to-confirm is slow to commit, fast to let go.** The hold fills over ~2s on `linear` (it's showing time passing); releasing early drains it in ~200ms on `ease-out`. Mirror timing makes backing out feel like a second commitment.
- **Dismiss one layer at a time.** Escape or a click outside closes the topmost layer only. A select open inside a modal closes the select and leaves the modal: portalled popovers sit outside the modal in the DOM, so the modal's outside-click handler fires unless the library treats them as nested layers (Radix and Base UI do; hand-built ones need it).
- **Commit when the cost of a mistake allows it.** Something light (a peek, a search field pulled down) can commit mid-gesture once past its threshold, and reversing the gesture undoes it. Something destructive commits only on release and stays reversible until then.
- **Grabbing something mid-animation takes it over.** Stop the animation and hand the position to the pointer. This rules out CSS keyframes for anything a gesture can touch: they restart from zero.
- **A drag that ends on a button doesn't click it**: ignore clicks for ~300ms after a drag ends. **A flick that ends over an input doesn't focus it**: ignore focus for ~200ms after a fast release.

## Numbers worth memorizing

| | |
| --- | --- |
| First tooltip delay / skip window | 500ms / 300ms |
| Hover open: submenu / nav menu / hover card | 100ms / 200ms / 600ms at rest |
| Drag start threshold | 10px touch, 2px mouse |
| Tension | iOS: follows at 0.55, approaches the dimension; capped: ≤ 20px |
| Velocity, gesture average: toast / sheet | 0.11 / 0.4 px/ms |
| Velocity at release (Motion): sheet | 500 px/s |
| Distance: toast / sheet | 45px / 25% |
| Long press | 500ms, canceled past 10px |
| Hold to repeat | first step at once, then 400ms, then every 60ms |
| Typeahead reset | 1000ms after the last key |
| Toast lifetime | 4000ms (6000ms with an action), paused while hovered, pressed, focused, or out of view |

The rest live next to the rule they belong to, in the section above or the reference file.

## Failure modes to catch

- Each tooltip waits its own delay as the pointer sweeps a toolbar → one provider, skip delay 300ms.
- Tooltips flash on as the cursor passes (shadcn's per-tooltip provider at `delayDuration = 0`) → one provider at 500ms.
- An instant tooltip still fades in → `[data-instant]` / `[data-state="instant-open"]` gets `transition-duration: 0ms`.
- A slider or sheet stops dead at its limit and the cursor carries on without it → tension past the end, spring back on release.
- `dragElastic={0.2}` as the "rubber band" → a constant ratio, not tension; use a curve.
- A sheet that only closes past a distance → add the velocity check.
- A scroll inside a sheet that overshoots the top and closes the sheet → scroll lock and the scrolled-ancestor check.
- A toast that keeps counting down while hovered, or in a background tab, or restarts from 4000ms on every leave → pause, then resume from what was left.
- A dead strip between toolbar buttons that closes the tooltip mid-sweep → hit areas that touch.
- A ⌘K menu that animates open → no animation for keyboard-triggered UI.
- Dragging a panel by its button also clicks the button → swallow the click after a drag.
- A card that lifts on hover flickers at its edge → hover on a parent that stays put, animate a child.
- Clicking outside a select inside a modal closes both → dismiss the topmost layer only.
- A plain click on a select re-picks the value under the cursor and closes it, or a page scroll on touch opens it → the opening guards in menus-and-popovers.md.
- Moving down a menu feels laggy, or submenus flash open on the way past → a 100ms open delay and a direction-aware safe area, not a grace timer.
- Arrowing through a list, the item under the idle cursor steals the highlight, or hovering the last item scrolls the list away → highlight on `pointermove`, focus with `preventScroll`.
- Every row lights up as the thumb scrolls a list → delay the touch press look, cancel the press on scroll.
- Enter in a Japanese IME sends the message mid-word → skip while composing (presses-and-keys.md).
- One trackpad swipe skips five carousel slides → one step per wheel gesture.
- A panel let go with Motion drag glides past its target → `dragMomentum={false}`, pick the target on release.

## Reporting

When you finish, list each interaction you changed with the question from the walk that caught it, what it did before, and what it does now, with the number that decides it ("Toolbar tooltips · Repetition · each waited 500ms → first waits 500ms, the rest open instantly within 300ms"). Then list what you checked and left alone, so the reader knows it was considered. If a detail needs a real device to judge (touch thresholds, flick velocity), say so instead of calling it done.

## Going deeper

- [dragging.md](dragging.md) — when a pointerdown becomes a drag, tracking, tension curves, the release tree, velocity, and the pointer lifecycle after
- [hover-and-timers.md](hover-and-timers.md) — tooltip groups in Radix, Base UI, and shadcn, hover intent, gap filling, and timers that pause and resume
- [menus-and-popovers.md](menus-and-popovers.md) — opening and picking in menus and selects, context menus, highlighting, typeahead, submenus and the safe triangle, hover-opened surfaces, dismissing
- [presses-and-keys.md](presses-and-keys.md) — the life of a press, long press, hold to repeat, double-click, IME and key repeat, wheel, trackpad, and pinch

---

<!-- Companion reference: dragging.md -->

# Dragging

Everything a hand-built drag needs, in the order a gesture happens: deciding whether to start, tracking, going past the edge, letting go. The numbers come from Vaul (drawers), Sonner and Base UI (toasts), Lapse (a draggable panel full of buttons), and dnd-kit and React Aria (reordering).

Before building any of this, check whether the gesture already exists in a library the project has. A bottom sheet is Base UI's Drawer (or Vaul, if the project already uses it), a swipeable toast is Sonner. Asked to build one from scratch, use them. Asked to fix a hand-written one, fix it in place with the rules below, and mention the library in your report instead of migrating unasked.

## 1. Starting: should this pointerdown become a drag?

Walk these checks in order on `pointerdown`/the first `pointermove`. Any "no" means the browser keeps the gesture: scroll, select, click.

```
Is it the primary button? (e.button === 0)
└── No → not a drag. Right-click opens the context menu, not a swipe.
Did it start on a child with a gesture of its own (input, textarea, select, slider, contenteditable, [data-no-drag])?
└── Yes → not a drag. The child owns the pointer.
    Buttons and links are not on this list: they can start a drag past the threshold below, and their click is swallowed if it became one (section 5).
Is text selected? (getSelection().toString().length > 0)
└── Yes → not a drag. The user is selecting, and a drag would throw the selection away.
Only for a container with scrollable content inside (a sheet, a drawer), when the pointer went down on that content:
│   Did it open less than 500ms ago?
│   └── Yes → not a drag. It's still animating in, and the finger is probably mid-scroll.
│   Is any scrollable ancestor between the pointer and the sheet scrolled away from its start?
│   └── Yes → not a drag. They're scrolling the content, not moving the container.
│   Did the content hit its top less than 100ms ago?
│   └── Yes → not a drag. A fast scroll that overshoots the top must not turn into a close.
│   Is it moving toward the open direction (up, on a bottom sheet) over content that can still scroll that way?
│   └── Yes → not a drag. The list scrolls. Only when nothing can scroll does the sheet take it, with tension (section 3).
│   (A handle, a slider, a card, a floating panel skip these four: they have no content to scroll, and they stay grabbable even mid-animation.)
Has the pointer moved past the start threshold on the drag axis?
├── Not yet → wait. Under 10px on touch, 2px with a mouse, 6px with a mouse on a draggable full of buttons (Lapse's panel), so a slightly shaky click stays a click.
├── Moved further on the other axis → drop the gesture. A horizontal swipe inside a sheet is a carousel, not a close.
└── Yes → it's a drag. From here it stays a drag until release.
```

Why each one exists:

- **The 100ms scroll lock** is from Vaul. People scroll fast on phones, so a flick that scrolls a sheet's content to the top keeps going and lands on the sheet itself, often fast enough to pass the velocity check and close it. Ignoring drags for 100ms after the content reaches the top separates "I was scrolling" from "now I'm dragging".
- **The start threshold** stops a tap from becoming a 1px drag and stops a button inside a draggable panel from losing its click. Touch gets more slack (10px) than a mouse (2px) because fingers wobble.
- **Once allowed, always allowed.** Never re-run the checks mid-gesture. A drag that stops halfway because some check flipped feels broken.
- **Lock the axis once** it's decided, by whichever delta was larger past the threshold. From then on only that axis moves.
- **Anchor the drag where it crossed the threshold,** not where the pointer went down, so the element starts moving from rest instead of jumping 10px to catch up.

## 2. Tracking: the element is the pointer

- Move it 1:1 with the pointer. No transition, no easing, no spring during the drag. Set `transition: none` on the element (and anything linked to it) when the drag starts, and restore it on release.
- Write `transform` on the element itself. Not React state per `pointermove`, and not a CSS variable on a parent: every write recalculates styles for all its descendants (it made Vaul lag with ~20 list items inside).
- **1:1 is for things being moved, not things reacting.** A sheet, a slider, a card being dragged follow the pointer exactly. Decorative things that react to the pointer (a tilt, a glow that follows the cursor, a parallax layer) go through a spring, because nothing in the real world snaps to a new position instantly. If it carries information (a chart's crosshair, a value readout), it's 1:1 again.
- Drive linked values (overlay opacity, the background's scale, a radius) from the same drag progress, so they can't drift: `opacity = 1 - progress`.
- **Ignore every pointer after the first** until release. A second finger otherwise makes the element jump to it.
- **Once the drag passes its threshold,** set `user-select: none` on the element and clear any selection the first pixels started (`getSelection()?.removeAllRanges()`). Not before: a press that never becomes a drag should still be able to select text.
- **Pointer capture:**
  - The draggable has no buttons inside (a sheet, a toast): capture on `pointerdown`, so the drag survives the pointer leaving the element.
  - The draggable is full of buttons (a toolbar, a panel): capture only once the drag passes its threshold. Capturing at `pointerdown` retargets the buttons' clicks to the panel.
- During the drag, `preventDefault()` `dragstart` and `selectstart`. Links and images under the pointer otherwise start a native drag-and-drop, and Chrome cancels the pointer stream.
- **End the drag exactly once, and know whether it was committed or canceled.**
  - `pointerup` commits: run the release decision in section 4.
  - `pointercancel`, `lostpointercapture` without a `pointerup`, and `contextmenu` cancel: the browser or the OS took the pointer, so the user never let go on purpose. Stop tracking and return to rest; never let a cancel dismiss on velocity.
  - **Escape cancels too.** It returns the element to where the drag started, with nothing committed (native drag and drop and dnd-kit do this; hand-built drags almost never do).
  - Guard the end with a flag, since `lostpointercapture` also fires after a normal `pointerup`. (Not `pointerout`: it bubbles, and fires every time the pointer crosses into a child.)

## 3. Past the edge: tension, not a wall

When the drag reaches a limit (a sheet fully open, a slider at 100%, a list's first item), the element keeps following the pointer, but each extra pixel moves it less. Nothing in the real world stops dead; it slows down first. A hard stop also makes the element detach from the pointer: the cursor keeps going and leaves the thing it was holding behind.

Pick the curve by what the element is allowed to do:

```
Can the element legitimately move further in this direction?
├── No, the direction is wrong (a toast swiped up, a sheet pulled above its top)
│   → capped: it gives a little and never more than ~20px.
└── Yes, but this is the end of its range (a slider at max, a list at its end)
    → iOS rubber band: follows at 0.55 at first, less and less after.
```

```ts
// Capped (Sonner). 10px → 5, 50px → 12.5, 100px → 15.4, never past 20.
function capped(delta: number, limit = 20) {
  return delta / (1.5 + Math.abs(delta) / limit);
}

// iOS rubber band. `dimension` is the size of the thing being dragged
// (the track's width, the sheet's height): bigger things stretch further.
function rubberBand(overshoot: number, dimension: number, c = 0.55) {
  const sign = Math.sign(overshoot);
  const x = Math.abs(overshoot);
  return sign * (1 - 1 / ((x * c) / dimension + 1)) * dimension;
}
```

Rules that go with it:

- **Motion's `dragElastic` is linear**: 0.2 moves the element 20% of every pixel, forever. That's a weaker drag, not tension. For tension, set `dragElastic={0}` and apply one of the curves above in `onDrag`, or drive the position from a motion value yourself.
- **Fill the gap the stretch opens.** A sheet that rubber-bands upward shows the page under its bottom edge. Extend its background past the edge: `::after { content: ""; position: absolute; top: 100%; left: 0; right: 0; height: 200%; background: inherit; }`.
- **A stretched control can change shape.** A slider track pulled past its end grows along the drag and thins across it, `scaleY = 1 - 0.3 * Math.min(1, stretch / 40)`, the way iOS volume sliders do. It reads as material being pulled. The value stays at its limit.
- **Release always returns to the limit** on a spring, about 500ms with no bounce, the way iOS settles a rubber band. Keep any value derived from the stretch clamped at 0, so a spring that overshoots never makes the track thicker than at rest or the value dip under its limit.
- A dampened direction can still produce a fast flick. Check the direction is allowed before letting velocity dismiss anything.

## 4. Letting go: distance OR velocity

A release decides between "go" and "come back". Distance alone ignores flicks: a fast, short swipe snaps back, and the user has to drag further than they meant to. Always check both:

```
On release:
├── Ended back at or past the rest position, or moving toward it at release → return to it.
├── Pulled back 10px or more from the furthest point it reached → return to it, even past the distance threshold.
│   They went far, changed their mind, and started bringing it back (Base UI's toast).
├── Velocity over the threshold, in an allowed direction → go (dismiss, next snap point).
├── Distance over the threshold → go.
└── Otherwise → come back, fast.
```

**A velocity threshold only means something with the method it was tuned on.** There are two, and their numbers are not interchangeable:

- **Gesture average**: total distance ÷ time since `pointerdown`. What Sonner and Vaul compute. It includes the slow start, so it reads far lower than the speed at release.
- **Release velocity**: speed over the last ~100ms of movement. What Motion's `onDragEnd` gives you as `info.velocity` (in px/s). It reads several times higher for the same flick.

| What's dragged | Distance | Gesture average | Release velocity |
| --- | --- | --- | --- |
| Toast swipe-to-dismiss | 45px | 0.11 px/ms (Sonner) | |
| Sheet / drawer close | 25% of its height | 0.4 px/ms (Vaul) | 500 px/s |
| Snap points: move one | dragged < 40% of the viewport | > 0.4 px/ms: exactly one point in the drag direction (Vaul) | |
| Snap points: skip | | > 2 px/ms: jump to the last point, or close (Vaul) | |

Light, small things dismiss on a gentler flick than big ones. Pick the column that matches how your code measures, and never pair a release velocity with a gesture-average number: at 110 px/s measured at release, almost any toast still moving gets dismissed.

**A pointer that sat still for ~90ms before release placed the element; it didn't throw it.** Whatever the method, skip the velocity check and decide on distance alone.

Throwing to one of several targets (a panel to a corner): take the release velocity, project the release ~140ms ahead (capped at ~400px), and pick the nearest target to the projected point. Above ~0.55 px/ms, direction beats distance: pick the target best aligned with the throw.

**Motion's `dragMomentum` is on by default, and it glides far.** On release it coasts to 0.8 × the release velocity (a 1000 px/s release travels 800px) over a 750ms time constant. That suits a free-floating canvas object. Anything that lands on a target (a panel, a card back in its slot, a snap point) gets `dragMomentum={false}`, and the release decision above picks where it goes.

After release:

- **Finish on a spring seeded with the release velocity,** so the element leaves at the speed it was moving. A fixed-duration ease makes every throw land the same way. Where the throw lands in view (a sheet thrown to a snap point, a panel thrown to a corner, a dragged card settling back into its slot), a subtle bounce (≤ 0.2) shows the force the drag put in; the same element moved by a button gets none. Something thrown off-screen gets no bounce: it would happen where no one sees it.
- **The exit starts where the finger left it** and continues in the swipe's direction. A toast swiped right leaves to the right from where it was, not from its resting spot.
- **Coming back is fast**: a spring around 300ms with no bounce. A slow snap-back reads as the UI arguing with the user.
- **A grab mid-animation takes over.** Stop the running animation and hand the position to the pointer. Springs and transitions allow it; CSS keyframes restart from zero and can't be caught.

## 5. After the drag

- **Swallow the click that ends a drag** started on a button: ignore clicks for ~300ms after a drag ends. Otherwise dragging a panel by its button also presses the button.
- **Don't let a released flick focus an input.** After a fast release, ignore focus for ~200ms. The finger lifting over an input wasn't a tap on it.
- On the handle of a sheet: a 250ms long-press cancels the tap action (they were about to drag), and a second tap within 120ms cancels the first (a double tap isn't two taps).
- A sheet's handle is a thin bar; its hit area isn't: `width: max(100%, 44px); height: max(100%, 44px)` on an invisible child.
- **While anything is being dragged, nothing else reacts to hover.** Buttons the dragged element passes over don't light up and tooltips don't open (Motion does this for its own gestures). The pointer is busy.

## 6. Reordering and dropping

- **On touch, a reorder without a handle starts on a hold**, not on distance: ~250ms with ~5px of tolerance (dnd-kit's documented setting). With only a distance threshold, every vertical scroll that starts on a row becomes a drag. With a handle, the handle gets `touch-action: none` and drags at once.
- **Dragging near the edge of a scroll container scrolls it.** In the outer 20% of the container (dnd-kit), speed grows the closer the pointer gets to the edge. Without it you can't move an item past what's visible.
- **Hovering a dragged item over a closed target opens it after ~800ms** (React Aria; macOS spring-loaded folders): a collapsed tree row expands, a tab switches. The user's hands are full, and this is the only way to reach a target they can't click.
- **The dragged item leaves a gap where it would land,** and the other items move out of its way on a spring. The pointer is busy, so the gap is the only answer to "where will this go?".

## 7. CSS for the surface

```css
/* The sheet is a gesture surface: the browser shouldn't pan it. */
.sheet { touch-action: none; }
/* touch-action only applies up to the nearest scroll container, so a list
   inside the sheet still scrolls natively. Keep its scroll from chaining
   to the page. */
.sheet .list { touch-action: pan-y; overscroll-behavior: contain; }
/* A horizontal carousel keeps vertical page scroll. */
.carousel { touch-action: pan-y; }
```

When the list is at its top and the pull is downward, the drag handler takes over from native scroll by calling `preventDefault()` in a non-passive `touchmove` listener on the list. This is the one place that listener is right (`/emil-mobile-native` rules it out for scroll chaining, which `overscroll-behavior` handles): only on the list, only at its top, only while pulling down. Check this one on a real iPhone: it's where hand-built sheets most often fail.

---

<!-- Companion reference: hover-and-timers.md -->

# Hover, Tooltips, and Timers

The details that depend on where the pointer is and how long it has been there.

## Tooltips

Three numbers, one rule each:

| | Value | Why |
| --- | --- | --- |
| First tooltip in a group | 500ms delay, then a 125ms fade + `scale(0.97)` from the trigger side | A pointer crossing the page shouldn't light up every label it passes. The delay is the cost of asking for the first one. |
| Every tooltip after it | 0ms delay, no animation | The user is now reading labels. Making them wait 500ms on each button turns a sweep across a toolbar into a stop-and-wait. |
| Warm window | 300ms after the last tooltip closes | Long enough to cross the gap to the next trigger, short enough that coming back later feels like a fresh request. |

The rules around them:

- **One provider around the whole group.** The skip-delay only works between tooltips that share a provider. Mount one at the app root first (Radix throws for a `Tooltip` with no provider above it), and none inside individual tooltips. A toolbar that needs different delays can nest its own.
  - Radix: `<Tooltip.Provider delayDuration={500} skipDelayDuration={300}>`. Its defaults are 700 and 300.
  - Base UI: `<Tooltip.Provider delay={500} timeout={300}>`. Its defaults are 600 and 400.
  - **shadcn/ui's `Tooltip` wraps every tooltip in its own `TooltipProvider` with `delayDuration = 0`.** Every tooltip is its own group, so nothing is ever warm, and with the 0 default every label flashes on as the pointer passes. Mount one `TooltipProvider` with the delays above at the app root, then remove the per-tooltip provider from `components/ui/tooltip.tsx`. Drop its slide-in too: the entrance is the fade and `scale(0.97)` above.
- **Kill the animation when instant, not only the delay.** A tooltip that skips its delay but still fades in for 125ms looks like it lags behind the pointer. Both libraries mark it: style `[data-instant]` (Base UI) or `[data-state="instant-open"]` (Radix) with `transition-duration: 0ms` / `animation: none`. The tooltip being replaced closes instantly too, so the two never overlap mid-sweep.
- **Close faster than you open** (about 100ms), and never put the hover-intent delay on closing. The delay is about a pointer arriving; on the way out it only holds a stale label on screen. This is for tooltips: hover cards and nav menus hold content the pointer moves into, and they get a close delay ([menus-and-popovers.md](menus-and-popovers.md)).
- **A click on the trigger closes its tooltip, and it stays closed until the pointer leaves and comes back.** The user has moved from reading the label to using the button, and the tooltip would cover what the click changed. For the same reason, focus that a pointer press caused doesn't open it (only keyboard focus does), and any scroll closes it.
- **A tooltip that answers a keypress opens immediately.** Focus via Tab, or a readout for a shortcut that was just pressed, gets 0 delay: the user asked for it.
- **Contiguous hover areas in a group.** Space toolbar buttons with padding inside the hit area, not margins between them. A dead strip between two buttons closes the tooltip mid-sweep, and the next one reopens: a flicker on every crossing.
- **Tooltips label, they don't hold.** Nothing clickable inside a tooltip, and nothing only a tooltip says. Touch users never see it.

## Hover intent for everything else

- **Hover comes from a pointer that moved.** Scrolling slides content under a still cursor and fires `pointerenter` on it: every card in a scrolled grid lifts and tooltips pop up along the way. Start hover UI from `pointermove`, or ignore enters that arrive while the page is scrolling.
- **Decorative hover effects wait ~100ms.** An illustration, a card that lifts, an icon that plays: start only after the pointer has been there 100ms, and only run the hover-end animation if the hover-start ran. Otherwise a cursor crossing the page leaves a trail of half-played animations.
- **Menus and lists that respond to hover highlight instantly.** No transition on the highlight background. Anything animated trails the cursor one step behind, and in a menu the pointer moves fast.
- **Submenus get a safe triangle.** The pointer heading diagonally toward a submenu crosses the next item in the parent menu. Without a grace area the submenu closes under it. Radix and Base UI menus do this for you; a hand-built menu needs the triangle described in [menus-and-popovers.md](menus-and-popovers.md), which only engages while the pointer heads toward the submenu, so ordinary movement in the parent never waits.
- **Hover reveals also reveal on focus.** Anything that appears on `:hover` also appears on `:focus-visible` (or `:focus-within` for a container), or keyboard users can't find it.
- **Hover effects don't run on touch.** Wrap them in `@media (hover: hover) and (pointer: fine)`. A tap fires `:hover` and leaves it stuck. Hover in JavaScript checks `e.pointerType === "mouse"` itself, and ignores mouse events for 50ms after a touch ([presses-and-keys.md](presses-and-keys.md)).

## Gaps the pointer crosses

When hover keeps something open (an expanded toast stack, a hover card, a mega-menu), every gap between its parts is a place where the pointer is suddenly "outside" and the thing collapses. Fill them:

```css
/* Each expanded toast fills the gap above it. +1px covers subpixel seams. */
.toast[data-expanded="true"]::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: 100%;
  width: 100%;
  height: calc(var(--gap) + 1px);
}
```

- **A trigger and its hover card are one hover area.** Bridge the offset between them with a pseudo-element on the content, or use the library's grace area.
- **Something leaving keeps its hit area until it's gone.** A toast animating out of an expanded stack still owns the space under the cursor; if it doesn't, the stack thinks the pointer left and collapses mid-exit.
- **Don't collapse on `pointerleave` while the pointer is down.** A swipe that drifts outside the stack is still the same interaction.

## Timers

Anything that disappears on its own (toasts, auto-advancing slides, "Copied!" states that revert) runs on a timer the user didn't start. They must never miss it because of something they did.

These are presentation timers. A real deadline (a session expiry, a reservation hold, an auction) never pauses: it keeps its absolute end time, and the display recomputes what's left from that when the tab comes back.

- **Pause while hovered, while pressed, while focus is inside, and while the tab is hidden or the window is in the background.** Hover or focus means they're reading or about to act. A hidden tab means they can't see it at all: a toast fired while they were in another tab would otherwise expire unseen. `visibilitychange` doesn't fire when they switch to another app with the browser still on screen, so listen for the window's `blur` and `focus` too (Radix).
- **Resume from what was left, not from the start.** A 4000ms toast hovered at 3500ms has 500ms left when the pointer leaves. Restarting the full timer makes toasts linger every time someone brushes past.
- **Never `setTimeout(fn, Infinity)`.** It fires immediately (the delay overflows to 0). A toast that should stay ("loading", a promise in flight, `duration: Infinity`) gets no timer at all.
- **Pause the whole stack together.** Hovering one toast holds all of them, so none expire behind the one being read.
- **Re-check after removals.** When a toast is removed while it holds focus, no reliable `focusout` follows; re-check `stack.contains(document.activeElement)` after every removal, or the stack stays paused forever.
- **Defaults:** 4000ms for a toast that only informs, 6000ms when it carries an action like Undo (the user has to read it and decide). Loading toasts never auto-close; when one resolves, its result starts a fresh timer.
- **The same toast fired twice updates the one on screen** instead of stacking a copy. Give it a stable `id` (Sonner replaces a toast with the same id) and restart its timer, so three saves in a row show one "Saved", not three.
- **Loading indicators have a minimum, both ways.** Wait ~150ms before showing one, so fast responses never flash it; once it's shown, keep it up at least ~300ms, so a response at 170ms doesn't produce a spinner that blinks for 20ms. Both are glitches; the second one looks like the screen flickered. Only the visible indicator waits: the button disables and guards against a double submit the moment the request starts (`/emil-forms-and-inputs`).

Hover, press, and focus overlap all the time, so track *why* it's paused, and only move between running and paused when the first reason arrives or the last one leaves. A plain `pause()`/`resume()` pair subtracts the elapsed time twice when two reasons overlap, and the toast expires early.

```ts
type Hold = "hover" | "press" | "focus" | "hidden" | "blurred";

function createTimer(duration: number, onExpire: () => void) {
  const holds = new Set<Hold>();
  let remaining = duration;
  let startedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done = false;

  const run = () => {
    if (done || remaining === Infinity) return; // Infinity: stays until dismissed
    startedAt = Date.now();
    timer = setTimeout(() => {
      timer = undefined;
      done = true;
      onExpire();
    }, remaining);
  };
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    remaining -= Date.now() - startedAt;
  };

  if (typeof document !== "undefined") {
    if (document.hidden) holds.add("hidden");
    if (!document.hasFocus()) holds.add("blurred");
  }
  if (holds.size === 0) run();

  return {
    hold(reason: Hold) {
      if (holds.has(reason)) return;
      holds.add(reason);
      if (holds.size === 1 && timer !== undefined) stop(); // running → paused
    },
    release(reason: Hold) {
      if (!holds.delete(reason)) return;
      if (holds.size === 0) run(); // paused → running
    },
    clear() {
      done = true;
      clearTimeout(timer);
    },
  };
}
```

Wire `hold`/`release` to `pointerenter`/`pointerleave` (`"hover"`) and `focusin`/`focusout` (`"focus"`) on the stack, `pointerdown` on the stack with `pointerup`/`pointercancel` on the document (`"press"`, so a press released outside the stack still lets go), `visibilitychange` (`"hidden"`) on the document, and `blur`/`focus` (`"blurred"`) on the window.

---

<!-- Companion reference: menus-and-popovers.md -->

# Menus, Selects, and Popovers

Everything that opens from a trigger and holds a list or a card: dropdown menus, selects, context menus, submenus, navigation menus, hover cards. The numbers come from Radix, Base UI, and React Aria. Where they disagree, this file picks one and says why.

All three libraries already do most of this. Before hand-building a menu, check for one; asked to fix a hand-built one, walk it through the sections below.

## 1. Opening

```
How did the press arrive?
├── Mouse, primary button, no Ctrl → open on pointerdown.
│   Press-drag-release then picks an item in one motion, the way native menus work.
├── Touch or pen → open on click.
│   A scroll that starts on the trigger never fires a click, so it never opens the menu.
└── Keyboard (Enter, Space, ArrowDown) → open with an item highlighted (below).
```

This is Radix Select's pattern. Radix DropdownMenu opens on `pointerdown` for every pointer type, so a Radix dropdown in a scrolling list on touch doesn't follow it; mention that in your report instead of patching the library.

What's highlighted on open depends on what the list is:

- **An action menu** opened by the keyboard highlights its first item (ArrowUp: its last). Opened by a pointer, it highlights nothing: a highlight under a pointer that hasn't moved makes Enter do something the user never chose.
- **A select** opens on its current value, however it was opened, scrolled so that value sits under the trigger. With no value, it falls back to the first enabled option.

- **The release from the opening press doesn't pick anything unless the pointer traveled.** A select lines its current item up under the trigger, so the `pointerup` of a plain click lands on an item. Ignore that `pointerup` if the pointer moved 10px or less since `pointerdown` (Radix). Base UI uses time instead: no pick for 200ms after opening, 400ms for the item lined up under the trigger. Use one or the other: with neither, every click on a select re-picks the current value and closes it.
- **Press, drag, release outside the menu closes it.** The trigger gets ~2px of slack so a trembling click doesn't count as leaving. The user dragged out on purpose: they've abandoned the menu.
- **The trigger is not "outside".** A press on the trigger of an open menu closes it once. If the outside-press handler counts the trigger as outside, it closes the menu and the trigger's own handler opens it again.
- **On a Mac, Ctrl+click is a right-click.** A left-click handler that opens on `pointerdown` checks `e.button === 0 && !e.ctrlKey`, or the dropdown and the context menu open together.

```tsx
// Radix Select's pattern. pointerdown handles the mouse; click handles touch, pen,
// and the click a keyboard or screen reader fires (detail === 0).
// openList(via) applies the highlight rules above: a select always opens on its
// value; an action menu highlights "first"/"last" only when opened by keyboard.
const pointerType = useRef("touch");

<button
  type="button" // inside a form, a bare <button> submits it
  onPointerDown={(e) => {
    pointerType.current = e.pointerType;
    if (e.pointerType === "mouse" && e.button === 0 && !e.ctrlKey) {
      // Stops the trigger from taking focus back from the list that just opened,
      // and from starting a text selection.
      e.preventDefault();
      open ? close() : openList("pointer");
    }
  }}
  onClick={(e) => {
    if (e.detail === 0) openList("first"); // Enter or Space
    else if (pointerType.current !== "mouse") open ? close() : openList("pointer");
  }}
  onKeyDown={(e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList(e.key === "ArrowDown" ? "first" : "last");
    }
  }}
/>
```

### Context menus

- **Right-click opens on `contextmenu`, and the release decides.** Released over an item, at any time, it picks that item (press-drag-release). Released anywhere else: within 500ms the menu stays open for a normal pick; later, it closes, because the user held, looked, and let go. Either way, the press that opened the menu can't also dismiss it as an outside press (Base UI holds outside-press dismissal for 500ms after a context menu opens, which also covers the release of a touch long press).
- **On touch, it's a long press**: 500ms, canceled by more than 10px of movement (the long-press rules in [presses-and-keys.md](presses-and-keys.md)).

## 2. Highlighting

- **Highlight on `pointermove`, not `pointerenter`, and only for `pointerType === "mouse"`.** Arrowing through a list scrolls items under a pointer that isn't moving; `pointerenter` fires on them and steals the keyboard's highlight. With `pointermove`, the highlight only follows the pointer when the hand actually moves, and a small wiggle after arrowing hands it back to the item under the cursor, as native menus do. `pointerleave` clears it.
- **The pointer never scrolls the list; the keyboard does.** A hover highlight focuses with `focus({ preventScroll: true })`. Otherwise hovering a half-visible last item scrolls the list, a new item slides under the cursor, gets hovered, scrolls again, and the list runs away. The keyboard highlight calls `scrollIntoView({ block: "nearest" })`, so it moves only as far as needed and never re-centers.
- **The highlight is instant.** No transition on its background (see Repetition in the skill).

## 3. Typeahead

Menus, selects, listboxes, and trees jump to an item when the user types its name.

- **The typed characters accumulate into one search, reset 1000ms after the last key** (Radix and React Aria; Base UI uses 500ms, which cuts off slower typists mid-word).
- **Typing the same letter again cycles** through the items starting with it: `b`, `b`, `b` steps through Banana, Blueberry, Brie.
- **A single letter searches from the item after the current one; a longer search starts at the current one.** Both wrap. Matching from the top every time would never get past the first match, and skipping the current item on "ba" would jump off a Bacon that still matches.
- **Space is part of the search while the buffer isn't empty.** Typing "new y" otherwise selects the item highlighted at "new ".

```ts
const search = useRef("");
const timer = useRef<number | undefined>(undefined);

// Call first in the list's keydown handler. null: not a typeahead key, let the
// list handle it. A number: the key went into the search, so preventDefault()
// and highlight that index (unchanged if nothing matched), and skip the list's
// own Space activation, on keyup too. `current` is -1 when nothing is highlighted.
function onTypeahead(e: KeyboardEvent, labels: string[], current: number): number | null {
  if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return null;
  if (e.key === " " && search.current === "") return null; // Space selects

  search.current += e.key.toLowerCase();
  clearTimeout(timer.current);
  timer.current = window.setTimeout(() => (search.current = ""), 1000);

  // "bbb" is one letter repeated: cycle on that letter.
  const s = search.current;
  const query = [...s].every((c) => c === s[0]) ? s[0] : s;

  // One letter moves on from the current item; a longer query starts at it,
  // so "b" → Bacon, then "ba" stays on Bacon instead of jumping to Bagel.
  const start = query.length === 1 ? current + 1 : Math.max(current, 0);
  for (let i = 0; i < labels.length; i++) {
    const index = (start + i) % labels.length;
    if (labels[index].toLowerCase().startsWith(query)) return index;
  }
  return current;
}
```

## 4. Submenus

- **A submenu opens after ~100ms of hover** (Radix, Base UI). Opening on `pointerenter` flashes every submenu the pointer crosses on its way down the parent. Longer, and it reads as broken. The arrow pointing toward the submenu opens it at once and highlights its first item; the one pointing back closes it and returns to the parent item. In a right-to-left layout those are ArrowLeft and ArrowRight respectively: resolve them from the writing direction, not hard-coded.
- **A safe area that reads the pointer's direction, not a timer, keeps it open.** On its way to the submenu the pointer crosses other parent items diagonally. A flat grace timer makes every ordinary up/down move in the parent feel laggy. React Aria's version is the simplest to hand-build:
  - On each `pointermove` (throttled to 50ms), take the angle of the move from the previous position. It's heading for the submenu if it points between the submenu's near top and near bottom corners, with that cone widened by 15° on each side.
  - While it's heading there, the parent's items ignore the pointer: `pointer-events: none` on the parent menu.
  - A move in any other direction hands the pointer straight back, and the item under it takes the hover as usual. Moving up and down the parent never waits.
  - A pointer that stops on its way gets 1000ms, then the item under it wins. Generous enough for someone with a tremor, short enough that a pause isn't a trap.
  - Drop it once the pointer lands in the submenu, and skip it entirely for touch and pen.

  Radix and Base UI draw a polygon from the point where the pointer left the item (Radix offsets it 5px back) to the submenu's near edge instead, and Base UI also gives up when the pointer slows below 0.1px/ms inside it. Same behavior; pick one approach.

## 5. Opening on hover

Different surfaces wait for different lengths of time before opening, because they cost different amounts when they open by accident:

| Surface | Open | Close | Why |
| --- | --- | --- | --- |
| Submenu | 100ms | when the safe triangle gives up | Small, attached to where the pointer already is |
| Navigation menu | 200ms, then instant for 300ms after one closes | 150ms | The pointer heading for the page crosses the nav bar; once one is open the user is browsing (Radix's numbers) |
| Tooltip | 500ms, then instant for 300ms | at once (~100ms fade) | [hover-and-timers.md](hover-and-timers.md) |
| Hover card / preview | pointer at rest for 600ms | 300ms | Covers content, so it needs real intent; holds rich content the pointer moves into |

- **"At rest" means the timer restarts on every movement.** Moves smaller than about 1.4px (`movementX² + movementY² < 2`, Base UI) are hand tremor and don't restart it. A card that opens 600ms after the pointer arrived, even though it kept moving, opens on everything the pointer drifts across.
- **Content the pointer moves into gets a close delay; a label doesn't.** A tooltip closes at once because nothing inside it is reachable. A hover card or nav panel waits ~150–300ms on `pointerleave`, so the trip across the gap from the trigger doesn't close it.
- **A hover-opened popover ignores a click on its trigger for 500ms** ("patient click", Base UI). The user was already clicking when hover opened it, and without this the click toggles it straight shut.
- **A hover card stays open while text inside it is selected, or while the pointer is down inside it.** Someone selecting a line in it drags out of its bounds; that's not leaving.
- **Hover-opened surfaces need a non-hover way in.** Focus opens them too, and on touch the trigger's tap is its own action (follow the link), so the card never shows. Nothing that's only in a hover card.

## 6. Dismissing

- **A press that started inside never dismisses, wherever it ends.** Selecting text in a popover and releasing outside it, or dragging a slider out of its bounds, is still using the popover. Remember where the `pointerdown` landed and ignore the release if it was inside.
- **A press that starts outside dismisses on `pointerdown` with a mouse, on the outside `click` on touch.** A scroll that starts outside fires `pointerdown` and no `click`, so on touch the popover survives a scroll.
- **Topmost layer only.** Escape and outside presses close the top layer; a select inside a modal closes the select and leaves the modal (see Patience in the skill).
- **Escape while an IME is composing doesn't close anything.** It cancels the composition. Track it yourself: set a flag on `compositionstart` and clear it on `compositionend`, after 5ms on Safari (Base UI; 0–1ms isn't enough), because Safari fires `compositionend` before the Escape `keydown` that ended it. Checking `e.isComposing` alone misses that keydown on Safari.
- **Where focus goes in a menu or popover depends on how it closed.** Escape, or picking an item, returns focus to the trigger. Closing by clicking elsewhere leaves focus where the click put it; pulling it back to the trigger would undo what the user just did. Modal dialogs always return focus (`/emil-touch-and-accessibility`).

---

<!-- Companion reference: presses-and-keys.md -->

# Presses, Holds, and Keys

What happens between a press and the action it causes, with a finger, a mouse, a key, or a wheel. The numbers come from React Aria (`usePress`, `useLongPress`, `useSpinButton`), Base UI, and Lapse.

## 1. The life of a press

```
pointerdown on the target       → show pressed (on touch inside a scroller, wait ~100ms first)
pointer leaves the target       → drop the pressed look; the press is still alive
pointer comes back              → pressed look returns
release over the target         → fire
release anywhere else           → nothing
an ancestor scrolls             → cancel: no pressed look, nothing fires
pointercancel                   → cancel
```

- **Sliding back on re-arms the press.** Leaving cancels the look, not the press. A thumb that slips off the edge and back still clicks on release, as native buttons do. Judge "over the target" by the finger's contact area (`pointer.width`/`height` around the point), not the single point, so a fat-finger release at the edge still counts.
- **Scrolling cancels a press.** While a press is held, listen for `scroll` on the document in the capture phase; any ancestor scrolling cancels it. Otherwise a touch that became a scroll leaves a stuck pressed state, or fires when the finger lifts.
- **On touch, a row inside scrolling content waits ~100ms before showing pressed** (Android's tap timeout; iOS delays content touches by about 150ms). Showing it on `pointerdown` lights up every row the thumb scrolls across. `:active` can't be delayed (a `transition-delay` on it does nothing useful), so drive the row's pressed look from a `data-pressed` attribute: set it from a 100ms timer started on `pointerdown`, clear it on scroll, `pointercancel`, or release, and don't style `:active` on these rows. A tap that lifts before the 100ms still sets it on release, for about 100ms, so the tap visibly registers. Buttons outside a scroller show pressed immediately, as `/emil-mobile-native` says.
- **JS hover handlers ignore touch.** `@media (hover: hover) and (pointer: fine)` gates CSS hover; a `pointerenter` handler has to check `e.pointerType === "mouse"` itself. iOS fires an emulated `pointerenter` with `pointerType: "mouse"` right after a tap, so also ignore mouse events for 50ms after any touch `pointerup` (React Aria). Media queries alone also fail on hybrid devices: a touch laptop matches `hover: hover`.
- **A control that acts on `pointerdown` ignores the `click` that follows.** A stepper or a menu trigger that already acted would act twice. Keep the `click` only when `e.detail === 0`: that click came from a keyboard or a screen reader, not the pointer.
- **Buttons inside an input never take its focus from a pointer.** A clear button, a stepper, a password reveal: `preventDefault()` on `mousedown` and act on the input. Otherwise pressing one moves focus off the input, the caret is lost, and on a phone the keyboard closes. Keyboard access is a separate question: a stepper can leave the tab order, because the arrow keys in the input do the same thing; a clear button or a password reveal has no equivalent key, so it stays focusable.

## 2. Long press

- **500ms, canceled by more than 10px of movement.** 500ms is React Aria's and Base UI's default; the 10px tolerance is Base UI's context menu (iOS uses 500ms and 10pt). Radix's context menu waits 700ms and cancels on any movement at all, which a finger can't hold still enough for.
- **When it fires, the release doesn't also click.** Mark the press as consumed and swallow the next `click`.
- **Suppress the native callout and selection on the target**: `-webkit-touch-callout: none` and `user-select: none` while held. iOS turns selection back on as you lift, and can still start one if you restore it immediately; React Aria restores it 300ms after release.
- **Quick press acts, held press reveals.** If the control has a default, the tap does it with no extra UI; the hold shows the choices (⌘Tab switches straight to the last app; holding shows the switcher). Never make the common case wait 500ms to find out it wasn't a hold.
- **A long press always has another way in**: right-click, a visible "more" button, a keyboard shortcut. People don't discover it on their own.

## 3. Hold to repeat

- **Steppers step once on press, then repeat after 400ms, every 60ms** (React Aria, Base UI). Stop at the min or max. Agents either never repeat, so going from 1 to 40 is 39 clicks, or repeat with no initial delay, so one click steps twice.
- **On touch, a moving finger stops the repeat.** More than ~8px of movement means it's a scroll that started on the stepper, and the value must not keep changing under it (Base UI).
- **Modifier keys change the step.** Shift+arrow or PageUp/PageDown step by 10, Home/End jump to the min/max (WAI-ARIA slider pattern; Figma nudges 1 and 10). Wire only the arrow keys and moving a value by 200 takes 200 presses.
- **Key auto-repeat is for things that step, not things that toggle.** Arrow navigation and steppers accept `e.repeat`. Anything that opens, toggles, or submits ignores it: holding Enter on a menu button otherwise opens the menu, then the repeats pick an item.

## 4. Double-click

- **Read `e.detail`, don't run a timer.** `detail` counts clicks at the user's OS double-click speed; a hand-rolled 300ms timer fights their setting.
- **Never delay the single click to see if a second one comes.** Design the single click as the first half of the double: click selects, double-click opens. Waiting makes every single click lag.
- **Rapid clicks don't select text.** `onMouseDown={(e) => { if (e.detail > 1) e.preventDefault(); }}` on a stepper or a button pressed in quick succession, or double-clicking + selects the label next to it.

## 5. Keys

- **Never fire a shortcut while an IME is composing.** In Japanese, Chinese, or Korean input, Enter confirms the word being composed. Check `e.isComposing || e.keyCode === 229` before Enter-to-send or single-letter shortcuts. Safari fires `compositionend` before the keydown that ended the composition, so where it matters (Enter-to-send, Escape-to-close) also track composition with a flag cleared 5ms after `compositionend` ([menus-and-popovers.md](menus-and-popovers.md)).
- **On a Mac, Ctrl+click is a right-click.** Anything that acts on a left `pointerdown` checks `e.button === 0 && !e.ctrlKey`, or it fires along with the context menu.
- **Single-letter shortcuts don't fire while typing** in an input, a textarea, or `contenteditable`.
- **A shortcut shows the button pressed**, keyboard-driven changes don't animate: both are in the skill's Repetition section.

## 6. Wheel and trackpad

- **A trackpad swipe is one gesture, not dozens of events.** It sends a burst of `wheel` events with a long inertia tail. Treat the burst as one gesture that ends after ~150ms of silence (Lapse), pick its axis once from the first events (`|deltaX| > |deltaY|`), and normalize line-mode deltas (`deltaMode === 1`) at 16px per line. Anything discrete driven by the wheel (a carousel, a page flipper, a stepped timeline) moves one step per gesture, or one swipe skips five slides.
- **The wheel changes a number field only while it's focused.** Over a focused field it steps the value and calls `preventDefault()` so the page doesn't scroll as well; over an unfocused one it scrolls the page. Otherwise scrolling past a form silently edits it.
- **A wheel event with `ctrlKey` is a trackpad pinch** (or Ctrl+wheel). Pass it through on scrollable content; on a zoomable canvas it's the zoom.
- **Zoom around the cursor, and multiply.** Keep the point under the cursor (or the pinch's starting midpoint) fixed on screen, and scale by a factor, never by adding to the scale. Zooming around the center makes people pan back to what they were pointing at. Pinch deltas are small and a mouse-wheel notch is around 100, so clamp before scaling: `scale *= Math.exp(-clamp(e.deltaY, -10, 10) * 0.01)`.
- **Scrubbing a value by dragging uses pointer lock** (`requestPointerLock()`), so the cursor never hits the edge of the screen mid-drag, and steps once per few pixels of accumulated movement (Base UI: 2px). Skip pointer lock on touch, where there's no cursor to lose.
