# Lapse

Lapse is a drop-in animation inspector for web apps: slow every animation down, record an interaction as a **take**, scrub it frame by frame against the real DOM, pin notes to the frame that feels wrong, and copy structured animation state an agent can act on. Framework-neutral — React is one integration, not a requirement.

It answers the one question a screenshot, a video, or the source file cannot: *what did this element actually look like 184ms into the transition, and how did that differ from a moment earlier?*

## Answering posture

Answer from this skill. When a question reaches past it — an exact type, a method signature, a default you're unsure of — read the installed package rather than guessing: `node_modules/@aiforui/lapse/dist/*.d.ts` is ground truth, and the panel's own behavior is in `dist/panel.mjs`. **Never invent an API surface.** Lapse's data contracts are deliberately honest about what they don't know (see *Grades*), and a plausible-sounding invented method is the one failure mode this skill exists to prevent.

If the user's project has Lapse installed, check the installed version before answering version-sensitive questions.

## Name and install

The package is **`@aiforui/lapse`**, and it is not on npmjs.org — it ships with the course from a private registry at `aiforui.dev`. Anyone reading a public `npm install lapse` line is reading the unscoped public naming; in this course everything is scoped.

```
# project .npmrc — safe to commit, holds no secret
@aiforui:registry=https://aiforui.dev/npm/
```

```bash
# the token lives USER-level, never in the project
npm config set "//aiforui.dev/npm/:_authToken" "$AIFORUI_TOKEN"
npm install -D @aiforui/lapse
```

Three rules that cause nearly every install failure:

1. **Never `${AIFORUI_TOKEN}` in the project `.npmrc`.** pnpm 11 refuses to expand credentials from a committed file (a committed `.npmrc` can point a scope at any host) and warns instead. Keep the credential user-level and npm, pnpm, and Bun all read it identically. Yarn Berry ignores `.npmrc` entirely and needs `npmScopes.aiforui` in `.yarnrc.yml` — Yarn *does* expand env vars, so that one keeps the `${AIFORUI_TOKEN}` form.
2. **Never alias it to a bare `lapse`** with npm's `npm:` syntax. The MCP server and the Playwright adapter both depend on the scoped name, so an alias installs two copies and `getSharedEngine()` returns a different engine in each — the panel would drive one and app code the other.
3. **401 means the token isn't reaching npm** (nearly always an unexported variable, not a bad token). **404 from npmjs.org** means the scope line isn't being picked up — check `.npmrc` is in the project root.

The companions live in the same scope and are covered by the same `.npmrc`: `@aiforui/lapse-mcp`, `@aiforui/lapse-playwright`.

## Mounting

Entry points: `@aiforui/lapse` (React + core re-exports) · `/core` (headless, dependency-free) · `/panel` (framework-neutral mount, React bundled inside) · `/install` (side-effect timing patches only).

```tsx
import { Lapse } from '@aiforui/lapse'
;<><YourApp /><Lapse /></>
```

```ts
// any framework, or none — React ships inside this entry
import { mountLapse } from '@aiforui/lapse/panel'
const lapse = mountLapse({ position: 'top-right' })  // await lapse.unmount() later
```

```html
<!-- no build step; first in <head>. The IIFE build exposes window.lapse.
     Serve dist/panel.global.js from the installed package — a scoped private
     package is not on a public CDN. -->
<script src="/vendor/lapse-panel.global.js"></script>
<script>lapse.mountLapse()</script>
```

`mountLapse()` is idempotent, returns `{ engine, unmount() }`, and takes the same options as `<Lapse>` (full prop table in [API.md](API.md)): `position` (8 edge slots, default `'bottom-left'` — the panel is draggable, snaps, and the dragged slot persists and wins over the prop), `engine` (defaults to the process-wide shared singleton, so `getSharedEngine()` in app code drives the same instance the panel does), `enter`, and `defaults`.

### The early-load race — the reason people think slow-mo "doesn't work"

Lapse slows time by patching `requestAnimationFrame`, `performance.now`, `Date.now`, `setTimeout`, and `setInterval`. **Any library that cached a reference to those before the patch keeps the real clock and keeps running at full speed.** Framer Motion and GSAP both cache.

`mountLapse()` and `import '@aiforui/lapse/install'` patch immediately (the panel itself waits for the DOM), so either can go first in the entry. But `<Lapse>` patches only when the component *mounts* — after everything imported above it. With the React component, the side-effect entry goes first:

```tsx
// main.tsx — must be the first import
import '@aiforui/lapse/install'

import { createRoot } from 'react-dom/client'
import { App } from './App'
```

**GSAP imported as an ES module** is invisible to auto-detection — `window.gsap` doesn't exist — so hand Lapse your instance once:

```ts
import { gsap } from 'gsap'
import { getSharedEngine } from '@aiforui/lapse'

getSharedEngine().registerGSAP(gsap)
```

What slow-mo covers: CSS transitions and `@keyframes`, the Web Animations API, rAF loops, JS timers, `<video>`/`<audio>`, SVG SMIL, GSAP, and anything reading the clock (Framer Motion). CSS/WAAPI scale via `playbackRate`, GSAP via global-timeline `timeScale`, and SMIL — which has no playback rate — is paused and pumped forward by the virtual clock each frame.

## The panel

Every shortcut takes <kbd>Shift</kbd> on purpose: plain keys belong to the page, so recording an interaction that uses <kbd>Space</kbd> or <kbd>Esc</kbd> never ends the take. <kbd>S</kbd> is the one plain-key exception, guarded against text entry. None fire while typing in an input.

| Key | Action |
|---|---|
| <kbd>⇧S</kbd> | Cycle speed — 1×, 0.75×, 0.5×, 0.25×, 0.1× |
| <kbd>⇧R</kbd> | Start / stop recording |
| <kbd>⇧⌥R</kbd> | Record a page load — reloads with recording live from `document_start` |
| <kbd>⇧Space</kbd> | Stop recording; otherwise pause/play (freezes time, or plays a video take) |
| <kbd>S</kbd> | Scope picker while idle — hold for a momentary session, tap to latch, <kbd>Esc</kbd> drops it |
| <kbd>⇧V</kbd> | Toggle video capture mode |
| <kbd>⇧C</kbd> | Copy the LLM export (while scrubbing) |
| <kbd>⇧D</kbd> | Cycle export detail level (while scrubbing) |
| <kbd>⇧A</kbd> | Toggle annotate mode (while scrubbing) |
| <kbd>⇧Esc</kbd> | Stop recording / clear the timeline |

Panel styles live in a shadow root and never leak into the app. Takes cap at 60s (plus a frame-count memory bound) and auto-stop when the tab has been hidden more than 5s — the take is kept and a toast names what ended it. Holding <kbd>⌥</kbd> over the panel reveals a bug button that copies a diagnostic bundle written for an agent to file; nothing is ever sent anywhere automatically.

## Takes

A take is one recorded interaction. Four kinds, and picking the right one is most of the skill:

- **Plain** (<kbd>⇧R</kbd>) — the whole page. Scrubbing freezes the page at the frame you're on and it is the *real DOM*, not a picture: hover elements, open devtools on them mid-transition.
- **Scoped** (<kbd>S</kbd>, then record) — hold <kbd>S</kbd> and click elements to build a selection, then record; only those are captured and everything else stays frozen during playback. On a page with a shimmer, a spinner, and a marquee this is the difference between a readable take and noise. Pause first (<kbd>⇧Space</kbd>) to catch a fast-moving element. Capture is gated by *geometry* — an element belongs to the scope when its center sits inside a scoped element's live-tracked box — with portalled dropdowns triggered from the scope captured through a separate channel.
- **Page load** (<kbd>⇧⌥R</kbd>) — the entrance choreography from the first paintable frame, with DCL / load / LCP / fonts as timeline markers. The one take you cannot get any other way, because by the time you press record normally the intro is over.
- **Video** (<kbd>⇧V</kbd>) — pixel truth for content DOM replay can't reproduce: canvas, WebGL, cross-origin iframes, `<video>`. The DOM recorder keeps running underneath, so markers and the export survive; what changes is that the page stays live and scrubbing seeks the recording instead of freezing the DOM. Annotations are replay-only. The panel suggests this once per page load if a visible cross-origin iframe is present when a DOM take starts.

## Annotations and the export

While scrubbing, <kbd>⇧A</kbd> turns the cursor into a picker over the frozen page: click an element mid-animation, type a note, and it pins to *that element at that moment* as a numbered marker. Annotations ride the export carrying each element's animation state at its own timestamp — so "the dropdown feels heavy on the way out" becomes a note on the dropdown at 340ms, where the exit is still at 92% opacity while the translate has already finished. Copying hands them over and clears them (setting-gated).

<kbd>⇧C</kbd> copies the export. Three filters and four detail levels:

| Filter | Contents |
|---|---|
| `active` | Only what's animating at the playhead |
| `interacted` | **Default this.** Only elements your interaction touched or set off; everything ambient collapses to one census line |
| `all-animations` | Everything |

| Detail | Adds |
|---|---|
| `brief` | One line per element — property names and timing only |
| `moderate` | **Default this.** Full values, ranges, interaction state |
| `detailed` | CSS variables, `@keyframes` source, transition conflicts |
| `granular` | Full structural element paths, environment (viewport, URL, UA, DPR) |

Reach for `detailed` when the bug is "two things are fighting over the same property" — that is exactly what the transition-conflict section reports. The export collapses repetition on its own: 26 dots staggering in become one `26 ×` line with the phase pattern, not 26 near-identical blocks.

## Moments

Nobody thinks "frame 137" — they think "right after the hover". Every take derives its own addressable vocabulary, and **every time-taking API accepts a moment id in place of milliseconds**, including offsets:

```ts
engine.seekTo('anim-1-peak')
engine.diff('click-1', 'settle')
engine.diff({ moment: 'jank-1', offsetMs: -50 }, 'jank-1')
```

Kinds: `start` · `end` · interaction (`click-1`) · `hover-1` / `hover-1-end` · `focus-1` · `anim-1-start` / `anim-1-peak` / `anim-1-end` · `settle` · milestones (page-load takes) · `note-1` · `jank-1` · `shift-1` · `route-1` · `state-1`.

Ids are deterministic within a capture (ordinals per kind, in time order) and deliberately **not** stable across captures — cross-capture alignment is the take-diff's job. The vocabulary describes the take you actually recorded, not a template: ambient animations get no start moment, and a take that never rests gets no `settle`. An unknown id fails with the take's full vocabulary in the message, so an agent that guesses wrong learns from the error.

## Diffs

**Two moments of one take** — `engine.diff(a, b)` / `engine.diffForLLM(a, b)`. Styles with signed deltas (`opacity 0.92 → 1 (+0.08)`), transforms decomposed into named channels (`transform.translateX: 34px → 48px (+14px)` — never raw matrix strings), mount/unmount, text changes, animation lifecycle (started / progressed / completed / ran entirely inside the window), and interaction state. Per-unit noise floors keep float churn out, so a diff is real changes rather than a wall of `0.9999 → 1`.

**Two builds** — record the same interaction before and after a code change and diff the takes. A `TakeRecord` is capture + inventory, plain JSON, diffable anywhere with no browser:

```ts
import { diffTakes, formatTakeDiffForLLM } from '@aiforui/lapse/core'
formatTakeDiffForLLM(diffTakes(before, after))
// ### CTA Button (match confidence 0.94)
// - "slide" (CSSTransition): duration 200ms → 320ms; easing ease-out → linear
// - at `settle`: opacity 1 → 0.8 (-0.2)
```

Two decisions make it trustworthy: elements are matched by identity features (role, accessible name, text, classes, rect, animated props) with per-pair confidence always reported and sub-threshold candidates listed for review rather than silently guessed; and time aligns by **moment name, never milliseconds** — `settle` vs `settle` is the question actually being asked, and "A settles but B never does" comes back as a finding rather than a mismatch.

This is the step people skip, and it is the one that catches the animation that got fixed while three others quietly changed.

## Jank and triggers

Both are recorded in every take — neither is opt-in.

**Why it stuttered.** Long frames with per-script attribution including forced synchronous layout (*"41ms in `recalcGrid`, of which 34ms forced synchronous layout"*), dropped-frame clusters, layout shifts resolved onto the take's own elements, and every animated property classified by the rendering work it forces (`height` = layout, `transform` = compositor). Stutters mint moments, so `diff('jank-1 -50ms', 'jank-1')` asks "what changed going into the stutter". The report always states its **tier** (`loaf` on Chromium, `frames` elsewhere — "no long frames" never quietly means "couldn't see them") and the **speed it recorded at**, because jank at 0.25× is not jank at 1×. `engine.setCaptureProfile('perf')` thins sampling so the recorder's own overhead barely touches the numbers, at the cost of coarser scrubbing.

**What set it off.** Every DOM change carries an edge back to the input that preceded it: *"click on 'Toggle panel' → `.open` added 4ms later (handler) → height transition started."* **Grades** are measurements, not heuristics — Lapse dispatches every page timer and rAF callback itself and counts real display frames between tasks:

- `handler` — the change happened in the input handler's own task. An 80ms handler keeps this grade.
- `scheduled` — it went through a timer or rAF, with the count carried.
- `unattributed` — Lapse won't claim a link it can't prove. A `fetch().then()` mutation never gets a `handler` grade, even at 7ms latency.

The word "caused" appears nowhere in the data contract. Typed text is suppressed (`(text input)`); shortcuts survive. Take-diffs gain a trigger-timing axis, which is what catches a debounce regression: *"class +open: 4ms (handler) → 210ms (scheduled)."* For state a framework owns there is an escape hatch, not introspection: `engine.markState('cart.count', 3)` mints a `state-N` moment.

## The review loop

When the user wants motion reviewed, run this — the order is the point:

1. **Leave existing motion as it ships.** Reviewing an animation that already exists starts from the current code, untouched — rebuild it first and there is no baseline to compare against. Only when the request is for a new animation, build it with the `emil-animate` skill first so the first attempt already uses sensible easing and duration instead of defaults.
2. **Drop to 0.25× and watch.** Most "feels off" becomes nameable at quarter speed — the scale starts too small, the opacity finishes long before the movement does, the exit is as slow as the entrance when it should be quicker. Worth doing before writing a single note, and worth doing with no agent involved at all.
3. **Record the interaction** (scoped, if the page is busy). This take is the baseline step 6 diffs against.
4. **Scrub to the frame where it stops feeling right** and annotate that element in plain language.
5. **Copy** — `interacted` at `moderate`. The agent now has the note, the element, the moment, and every property value at that moment; it does not have to reconstruct which element or which moment was meant.
6. **Record the same interaction again and diff the two takes** to confirm the change did what was asked and nothing else.

## Deeper reference

| Question | File |
|---|---|
| Headless / programmatic control, engine methods, core exports, types | [API.md](API.md) |
| Letting an agent drive it — MCP tools, Playwright adapter, CI assertions, the browser extension | [AGENTS.md](AGENTS.md) |
| Slow-mo not working, empty or noisy takes, scrub or install failures | [TROUBLESHOOTING.md](TROUBLESHOOTING.md) |

---

<!-- Companion reference: AGENTS.md -->

# Letting an agent drive Lapse

Lapse deliberately ships **no click, hover, or type tools**. The calling agent already has browser tooling for that. Lapse is the instrument, not the hand: your tools do the interacting, Lapse does the seeing.

## MCP server

```bash
claude mcp add lapse -- npx @aiforui/lapse-mcp --launch
```

`npx` resolves through the same `.npmrc`, so if the install worked this does too. Modes: `--cdp http://localhost:9222` attaches to a browser you already run (the primary mode); `--launch [--headed]` lets the server launch one.

### The flow

1. `lapse_attach` → `lapse_goto` — the page boots instrumented (patches land before page scripts cache the clock).
2. `lapse_record_start` → *interact with your own browser tools* → `lapse_record_stop`. The stop response hands back the take's **moment vocabulary**.
3. Ask by name, never by frame number:
   - `lapse_diff { a: "click-1", b: "settle" }`
   - `lapse_export { ref: "anim-1-peak" }`
   - `lapse_inventory { ref: "settle" }` — pair with `lapse_screenshot_at` at the same ref to map what you *see* onto a `path` you can inspect
   - `lapse_inspect { path, ref }`
4. `lapse_release` — unfreeze page time before interacting again.

### Tools

| Tool | What it does |
|---|---|
| `lapse_status` | connection + engine state |
| `lapse_attach` | attach to a page (`urlIncludes` / `pageIndex`, or a fresh one) |
| `lapse_goto` | navigate the attached page |
| `lapse_record_start` | begin a take — `scope` selectors, `speed`, `profile: "perf"`, `trace: true` |
| `lapse_record_stop` | end the take → summary + moment vocabulary (+ CDP renderer summary when traced) |
| `lapse_moments` | the named landmarks |
| `lapse_seek` | freeze the page at a moment |
| `lapse_export` | animation-state markdown at a moment |
| `lapse_diff` | what changed between two moments (markdown or structured) |
| `lapse_inspect` | one element's state at a moment |
| `lapse_inventory` | the element cast list |
| `lapse_screenshot_at` | seek + screenshot (inline image or file path) |
| `lapse_mark_state` | record an app-state change into the take (→ `state-N` moment) |
| `lapse_take_save` / `lapse_take_diff` | save takes; motion changelog between two saved takes |
| `lapse_release` | unfreeze page time |

Errors teach: an unknown moment id comes back with the take's full available vocabulary in the message.

### Git diff for motion, from an agent

```
lapse_take_save { path: "before.json" }
      …change the code, reload, record the same interaction…
lapse_take_save { path: "after.json" }
lapse_take_diff { a: "before.json", b: "after.json" }
```

When both takes carry perf data the changelog gains a performance axis (`long frames 12 → 2`). Cross-tier or cross-speed comparisons are **refused with the reason**, never fudged.

### The cleanest jank measurement

```
lapse_record_start { profile: "perf", trace: true }
      …interact…
lapse_record_stop
```

`profile: "perf"` thins frame sampling so Lapse's own overhead barely touches the measurement. `trace: true` runs a CDP trace (Chromium) and the stop response gains layout / style / paint / raster / GPU costs bucketed between moments — *"between `jank-2` and `jank-3`: 43.7ms layout"*.

## Playwright adapter

Same primitives against a page your own harness drives — which is how you assert on motion in CI. Not "does the class get added", but "did the duration change".

```ts
import { attach } from '@aiforui/lapse-playwright'

// Attach BEFORE goto: the inject bundle boots at document_start, so the
// timing patches land before page scripts cache the clock.
const sac = await attach(page)
await page.goto('https://your-app.test')

await sac.record()                    // or { scope: ['.hero'] }, { profile: 'perf' }
await page.click('.cta')              // drive the page yourself
await page.waitForTimeout(800)
const take = await sac.stop()         // summary + the moment vocabulary

take.moments
await sac.diff('click-1', 'settle')   // markdown
await sac.diffData('start', 'end')    // structured FrameDiff
await sac.seek('anim-1-peak')
await sac.screenshotAt('anim-1-peak', { path: 'peak.png' })
await sac.inventory('settle')
await sac.inspect(path, 'anim-1-start')
await sac.release()                   // unfreeze before interacting again
```

| Method | Returns |
|---|---|
| `attach(page)` | `LapseHandle` — registers the init script; before navigation is higher fidelity |
| `record(opts?)` | start a take — `{ scope }` CSS selectors, `{ profile: 'perf' }` |
| `stop()` | `TakeSummary` — duration, counts, full moment vocabulary |
| `perfTrace()` | CDP renderer trace around a take — start **before** `record()`, `trace.stop()` **after** `stop()` |
| `moments()` | the named landmarks |
| `seek(ref)` | freeze at a moment (ms, id, or `{ moment, offsetMs }`) |
| `exportMarkdown(ref?, opts?)` | animation-state report (`detail`: brief → granular) |
| `diff(a, b, opts?)` / `diffData(a, b)` | markdown / structured diff |
| `inspect(path, ref?)` | one element's snapshot + animation rows |
| `inventory(ref?)` | the cast list; a ref seeks first so rects belong to a named moment |
| `take()` | portable `TakeRecord` for inter-capture diffing |
| `markState(name, value)` | app-state change → `state-N` moment |
| `screenshotAt(ref, opts?)` | seek + screenshot of the frozen frame (PNG buffer) |
| `setSpeed(x)` | slow-mo capture |
| `release()` | exit scrub mode, page time live again |

`peerDependency`: `playwright-core` (or `playwright`) ≥ 1.40. Everything crossing the page↔Node boundary is plain JSON — the engine and live elements never leave the page. Unknown moment ids throw with the take's vocabulary in the message.

Take records are plain JSON, so one can be committed and diffed against later with `diffTakes` — no browser at diff time.

## Browser extension

Loads Lapse on **any website**, injected into the page's own JS context at `document_start`, so it wins the early-load race even against libraries that cache time functions.

The toolbar icon toggles the panel on the current tab; timing is patched silently at page load regardless, so animations are covered the moment the panel opens. Clicking again hides it and resets the page to 1×.

Right-click the icon → **Options** (synced via `chrome.storage`, reaching open tabs live): panel position and entrance animation · site access (everywhere / listed sites / everywhere except listed) · recording defaults (capture mode, auto-record on scope pick, max take duration) · timeline layer visibility (bursts, hover bursts, milestones, annotations, layout-shift dots, and the off-by-default dropped-frame heat strip — painting only, takes record everything either way) · export defaults (detail, filter, clear-annotations-on-copy, per-section includes).

It won't run on `chrome://` pages, the Chrome Web Store, or `data:`/`about:` URLs — Chrome blocks content scripts there.

The extension is also the fastest way to study motion you like: slow someone's transition to 0.25×, record it, scrub to the middle, and read the actual easing and durations instead of guessing from a video. "Why does this feel better than mine" is usually a question about timing, and timing is the thing you can't eyeball.

---

<!-- Companion reference: API.md -->

# Programmatic API

Everything the panel does is available headlessly on the engine — no panel, no React, no UI dependency. `@aiforui/lapse/core` is dependency-free.

## Getting an engine

```ts
import { getSharedEngine } from '@aiforui/lapse'      // or '@aiforui/lapse/core'
const engine = getSharedEngine()   // the process-wide singleton <Lapse> uses by default
```

```ts
import { LapseEngine } from '@aiforui/lapse/core'
const engine = new LapseEngine()  // isolated — only when you deliberately want a second one
```

`@aiforui/lapse/install` installs the shared engine, so importing it and calling `getSharedEngine()` always refer to the same instance. Pass a private engine to `<Lapse engine={…}>` / `mountLapse({ engine })` only to isolate; otherwise app code and the panel would drive different engines.

## Engine

Anywhere a time is taken, the parameter is a `TimeRef`: virtual ms, a moment id, or `{ moment, offsetMs }`.

### Speed and installation

```ts
engine.setSpeed(0.25)          // arbitrary factor; the panel's own steps are 1 / .75 / .5 / .25 / .1
engine.getSpeed()
engine.install()               // patch timing APIs now without changing speed — wins the early-load race
engine.registerGSAP(gsap)      // ES-module GSAP (window.gsap fallback otherwise)
```

`setSpeed` and `startRecording` install on demand, so `install()` is only needed up front.

### Recording

```ts
engine.startRecording()                                        // whole page
engine.startRecording(null, [document.querySelector('.hero')!]) // element-scoped
engine.startPageLoadRecording({ video: true })                 // from document_start (see pageload.ts)
const capture = engine.stopRecording()                         // → TimelineCapture
engine.getCapture()
engine.state                                                   // 'idle' | 'recording' | 'scrubbing'
engine.autoStopReason                                          // why THIS take auto-stopped, or null
engine.takeToken                                               // compact unique id of the current take
engine.markState('cart.count', 3)                              // → a `state-N` moment; false when not recording
```

### Scrubbing and playback

```ts
engine.seekTo('anim-1-peak')
engine.previewSeek(340)          // show a frame WITHOUT moving the playhead
engine.toggleTakePlayback()      // one control surface for DOM and video takes
engine.takePlaying               // …takePlayable, videoTake
engine.setPlaybackRegion({ startMs: 100, endMs: 480 })   // loop region, session-only; null clears
engine.subscribeTakeTime((virtualMs) => {})              // playhead stream while playing
engine.release()                 // unfreeze page time, drop the take, back to live
```

After `stopRecording()` on a DOM take the page's JS time is **frozen** for scrubbing. Interacting with the page again needs `release()` first.

### Moments, inventory, diffs

```ts
engine.moments()                       // MomentIndex | null — the take's vocabulary
engine.inventory()                     // Inventory | null — structural path, label, role, accessible
                                       // name, live rect, visibility, animated props per element
engine.diff('click-1', 'settle', opts?)          // FrameDiff | null
engine.diffForLLM('hover-1', 'settle', 'moderate')
```

The inventory is what an agent's vision maps "the rocket" onto: pair it with a screenshot of the same seeked moment, then take the resolved `path` into every later call. Semantic selection stays agent-side by design — no OCR or vision ships in Lapse.

### Annotations

```ts
engine.addAnnotation(el, 'ease this out slower', 500, point?)   // replay takes only, while scrubbing
engine.annotations                                              // readonly records, in numbering order
engine.updateAnnotation(id, comment)
engine.removeAnnotation(id)                                     // survivors renumber contiguously
engine.clearAnnotations()
```

### Export

```ts
engine.generateExport(time, filter?)                            // TimelineExport | null (structured)
engine.exportForLLM(time, filter?, detail?, audience?)          // markdown
```

Defaults: `filter = 'active'`, `detail = 'moderate'`, `audience = 'agent'`. The audience matters — `'chat'` applies the user's per-section export trims (the panel's copy button, where the user owns the paste budget); `'agent'` always carries every section, because an integration that never heard of audiences must not silently inherit someone's trims. Suppressed sections leave a breadcrumb, never a silent gap.

### Settings (the extension's options panel sets these)

```ts
engine.setCaptureMode('video')            // 'replay' | 'video' — per-origin, persisted
engine.setDefaultCaptureMode('replay')    // global default; loses to any explicit per-origin choice
engine.setCaptureProfile('perf')          // 'standard' | 'perf' — thinned sampling for clean jank numbers
engine.setScopeAutoRecord(true)           // scope pick starts recording immediately (default false)
engine.setClearAnnotationsOnExport(false) // keep annotations after copying (default true)
engine.setExportScreenshot(true)          // save a screenshot on copy (extension-only capability)
engine.setExportSections({ perf: false }) // chat-channel section toggles
engine.setMaxTakeDurationMs(30_000)       // default 60_000
```

### Lifecycle and diagnostics

```ts
engine.subscribe(() => {})     // state change listener → unsubscribe fn
engine.getDiagnostics()        // state, speed, captureMode, timingInstalled, gsapRegistered, capture counts
engine.destroy()
```

## Core module exports

From `@aiforui/lapse/core` (the main entry re-exports most of these):

| Export | Purpose |
|---|---|
| `LapseEngine`, `getSharedEngine`, `resetSharedEngine` | the engine |
| `diffFrames`, `formatDiffForLLM`, `decomposeTransform`, `FRAME_DIFF_VERSION` | intra-take diff |
| `computeMoments`, `resolveTimeRef`, `unknownMomentMessage`, `MOMENTS_VERSION` | moments |
| `buildInventory`, `animatedPropsByPath`, `INVENTORY_VERSION` | element inventory |
| `diffTakes`, `formatTakeDiffForLLM`, `scorePair`, `TAKE_DIFF_VERSION` | inter-take diff (pure, no browser) |
| `classifyPropertyCost`, `formatPerfForLLM`, `summarizePerf`, `PERF_VERSION` | perf report |
| `generateExport`, `formatExportForLLM`, `getFrameAtTime`, `DEFAULT_EXPORT_SECTIONS` | export |
| `generateBugReport`, `collectDiagnostics`, `logEvent`, `getLogEntries` | diagnostics |
| `fitSpringFromEasing`, `describeFittedSpring` | recover spring params from a baked `linear()` trace |
| `realPerfNow`, `realRaf`, `realDelay`, `withRealTimeout` | unpatched clock — for machinery that must ignore slow-mo |
| `armPageLoadRecording`, `maybeStartPageLoadRecording` | page-load arming |
| `DEFAULT_MAX_TAKE_DURATION_MS` | `60_000` |

Every structured payload carries a schema version (`v: 1`) so an external parser can tell when a contract changed.

## Types

```ts
import type {
  AnimationInfo, TimelineCapture, TimelineExport, FrameSnapshot, ElementSnapshot,
  PropertySnapshot, FrameAnimation, CaptureMilestone, Rect,
  ExportFilter, OutputDetailLevel,
  Moment, MomentIndex, MomentKind, TimeRef,
  FrameDiff, ElementDiff, AnimationDelta, StyleDelta, StateDiff, DiffOptions,
  Inventory, InventoryEntry, TakeRecord, TakeDiff, TakeDiffOptions,
  PerfReport, PerfTier, PropertyCostTier, LongFrame, FrameGapCluster, PerfLayoutShift,
  CaptureEvent, CaptureEventLog, CausalityLog, CausalityMutation, TriggerGrade,
} from '@aiforui/lapse'
```

## React hooks

**Every hook requires a `<LapseProvider>` above it** — `useLapseEngine` throws without one, and `useTimeline` / `useSpeed` both go through it. `<Lapse>` renders its own provider around the panel *inside a portal*, so it does not cover your app's tree: wrap the components that call these hooks yourself.

```tsx
import { LapseProvider, useLapseEngine, useTimeline, useSpeed } from '@aiforui/lapse'

<LapseProvider>          {/* engine defaults to the shared singleton */}
  <YourControls />
</LapseProvider>

const { speed, isPaused, setSpeed, togglePause } = useSpeed()

const {
  state,           // 'idle' | 'recording' | 'scrubbing'
  capture,         // TimelineCapture | null
  scrubTime,       // ms
  startRecording, stopRecording, seek, release, exportLLM,
} = useTimeline()
```

## Panel props

`<Lapse>` and `mountLapse()` take the same object:

| Prop | Default | Meaning |
|---|---|---|
| `position` | `'bottom-left'` | One of 8 slots. The panel is draggable and the dragged slot persists across reloads, **overriding this prop** |
| `engine` | shared singleton | The engine the panel drives |
| `enter` | `false` | Spring the panel in from its slot's edge on mount — for a deliberate summon; silent mounts must not re-announce |
| `defaults` | — | `LapseUiDefaults`: `exportFilter`, `detailLevel`, and per-layer `timeline` visibility. A starting point for the panel's session state, not an override — the user's in-session switches always win |

Timeline layers (`bursts`, `hoverBursts`, `milestones`, `annotations`, `shifts` default on; `heat`, the dropped-frame strip, defaults off) are **painting only** — the take always captures everything, so flipping a layer on later re-reveals data from the same recording.

---

<!-- Companion reference: TROUBLESHOOTING.md -->

# Troubleshooting

## Slow-mo doesn't affect my animations

Nearly always the **early-load race** — see SKILL.md for the fix (`/install` first, or `registerGSAP`).

Two things confirm the diagnosis before you go changing imports:

- **"CSS slows down but my JS animation doesn't"** is the signature. CSS transitions and `@keyframes` scale via `playbackRate` and don't depend on the patches at all, so a split like that means a library cached the clock.
- `engine.getDiagnostics()` reports `timingInstalled` and `gsapRegistered` — what actually happened, rather than what the entry file looks like it does.

## The panel controls one thing and my app code controls another

Two engines exist. Causes, in order of likelihood:

1. The package was **aliased** to a bare `lapse` with npm's `npm:` syntax, so two copies are installed and each has its own module-level singleton. Remove the alias — the MCP server and the Playwright adapter both depend on the scoped name.
2. A private `new LapseEngine()` was passed to `<Lapse engine={…}>` or `mountLapse({ engine })`. That is what the option is *for*; drop it to share the singleton.
3. Duplicate copies from a monorepo hoisting split. Check `node_modules/@aiforui/lapse` resolves to one path.

## The panel never appears

- `mountLapse()` throws outside a browser. In Next.js or any SSR framework, render `<Lapse />` from a client component, or call `mountLapse()` inside an effect / a client-only entry.
- `mountLapse()` is idempotent — a second call while mounted returns the existing handle rather than mounting twice.
- The extension can't inject on `chrome://` pages, the Chrome Web Store, or `data:`/`about:` URLs.

## A shortcut does nothing

Every hotkey takes <kbd>Shift</kbd>, none fire while the focus is in a text input, and several are state-gated: <kbd>⇧C</kbd>, <kbd>⇧D</kbd>, and <kbd>⇧A</kbd> only work **while scrubbing**; <kbd>S</kbd> only works **while idle**. Annotations are replay-only — <kbd>⇧A</kbd> is inert on a video take.

## Install fails

Match the symptom, then apply the setup in SKILL.md:

- **401** — the token isn't reaching npm. Almost always an unexported variable, not a bad token.
- **404 from npmjs.org** — the scope line isn't being picked up. Check `.npmrc` is in the project root.
- **pnpm warns and ignores the credential** — `${AIFORUI_TOKEN}` is in the project `.npmrc`. Move it user-level.
- **Yarn Berry ignores everything** — it doesn't read `.npmrc` at all; it needs `.yarnrc.yml`.
- **CI** — add `AIFORUI_TOKEN` as a secret and expose it to the install step.

## The take is unreadable noise

A page with a shimmer, a spinner, and a marquee buries the one transition you care about. Two independent fixes, use both:

- **Scope the take.** Hold <kbd>S</kbd>, click the elements that matter, then record. Everything else stays frozen during playback.
- **Filter the export** to `interacted`. Ambient animations collapse into a single census line instead of eating the context budget.

Can't click a fast-moving element with the scope picker? Freeze the page first with <kbd>⇧Space</kbd>, then pick.

## Scrubbing shows nothing / the wrong thing

- **Canvas, WebGL, cross-origin iframes, `<video>` content** cannot be reproduced by DOM replay. Use a video take (<kbd>⇧V</kbd>) — the DOM recorder keeps running underneath, so markers and the export survive. The panel suggests this once per page load when a visible cross-origin iframe is present at the start of a DOM take.
- **Playing `<video>`/`<audio>` is paused while you scrub** (video pixels aren't DOM-replayable) and resumes from where it stopped when the timeline is cleared. SMIL timelines are seeked exactly via `setCurrentTime`.
- **The entrance animation isn't in the take** — by the time you pressed record it was over. That's what the page-load take (<kbd>⇧⌥R</kbd>) exists for.

## The page is frozen / I can't interact after recording

Expected. A DOM take freezes page JS time for the scrub session — rAF callbacks and timer handlers would otherwise keep animating live under the replay. `release()` (or <kbd>⇧Esc</kbd>) returns time to live. From MCP or Playwright, `lapse_release` / `sac.release()` before interacting again.

Video takes are the exception: the page stays deliberately live behind the overlay.

## The recording stopped on its own

Takes cap at 60s (plus a frame-count memory bound) and auto-stop when the tab has been hidden more than 5s. The take is kept and a toast beside the panel names what ended it; `engine.autoStopReason` carries it programmatically. Raise the cap with `engine.setMaxTakeDurationMs(ms)` or the extension's max-take-duration option.

If a **video** take clears itself instead, webm assembly timed out (10s watchdog) — the log names it.

## The jank numbers look wrong

- **Check the recording speed the report states.** Jank at 0.25× is not jank at 1×, and the report always says which it measured.
- **Check the tier.** `loaf` (Chromium's `long-animation-frame` observer) sees per-script attribution; `frames` is the fallback everywhere else. "No long frames" never quietly means "couldn't see them" — the tier tells you which claim you're reading.
- **The recorder is in the measurement.** `engine.setCaptureProfile('perf')` (or `profile: 'perf'` from MCP/Playwright) thins frame sampling so the recorder's own main-thread share shrinks, at the cost of coarser scrubbing. Lapse also reports its own directly-measured overhead.

Recording is heavy on very large or complex pages — it snapshots the DOM every frame. Speed control alone costs nothing and works everywhere.

## An unknown moment id

The error carries the take's full vocabulary — read it rather than guessing again. Two legitimate absences: ambient animations get no start moment, and a take that never comes to rest gets no `settle`. The vocabulary describes the take you actually recorded.

Moment ids are deterministic within one capture but **not stable across captures**. Comparing two takes is `diffTakes`'s job, and it aligns by moment *name*, never by millisecond.

## A trigger says `unattributed`

That is the answer, not a failure. Grades are measurements: `handler` means the mutation happened in the input handler's own task, `scheduled` means it went through a timer or rAF, and `unattributed` means Lapse won't claim a link it can't prove. A `fetch().then()` mutation never earns a `handler` grade even at 7ms latency. For state a framework owns, `engine.markState(name, value)` is the escape hatch — Lapse never introspects renderers.

## Filing a bug

Hold <kbd>⌥</kbd> over the panel to reveal the bug button. It copies a diagnostic bundle — engine state, recent internal events, environment — written for an agent to file. Nothing is sent anywhere automatically. Programmatically: `generateBugReport()` from `@aiforui/lapse/core`.
