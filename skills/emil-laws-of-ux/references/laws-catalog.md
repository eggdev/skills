# Complete Laws of UX Catalog (All 30 Laws + 8 Articles)

Canonical reference synthesized from every page on `https://lawsofux.com/` (Jon Yablonski, 2nd Edition, 2024): all 30 law/psychology entries and all 8 published articles (2015-2024).

Grouped into the 6 evaluation lanes used by `emil-laws-of-ux`. Every entry co-locates its origin, psychological mechanism (*why*), official takeaways, measurable pass bar, adversarial failure signatures, and concrete positive fix.

---

## Lane 1: Speed, Motor Effort & Flow

### 1. Doherty Threshold
- **Source:** `https://lawsofux.com/doherty-threshold/` | Category: Theory | Tags: usability, time
- **Origin:** Walter J. Doherty & Ahrvind J. Thadhani (1982, "The Economic Value of Rapid Response Time", IBM Technical Report GE20-0752-0; building on Thadhani's 1981 *IBM Systems Journal* study), which challenged the older `2,000ms` standard by showing user productivity rises sharply with subsecond (`< 1,000ms`) system response; Jon Yablonski's *Laws of UX* codifies the modern Doherty Threshold target at `400ms` so neither human nor computer waits on the other.
- **Definition & Why:** Productivity soars when a computer and its users interact at a pace (`< 400ms`) where neither waits on the other. Past `400ms`, attention drifts toward competing thoughts and perceived control drops.
- **Takeaways:**
  - Provide system feedback within `400ms` to hold attention and sustain productivity.
  - Use perceived performance (optimistic UI, skeletons matching final geometry) to shorten perceived wait time.
  - Engage users visually during background processing with lightweight feedback or animation.
  - Show progress bars on longer work because percent-done indicators make waits tolerable regardless of exact linearity.
  - Note the trust exception: purposeful brief pacing on high-stakes verification (e.g., security checks, complex matching) can increase perceived thoroughness when real work is communicated clearly.
- **Measurable Pass Bar:** Visible UI acknowledgment (state change, optimistic row, skeleton, `aria-busy`, or progress bar) arrives in `<= 400ms` for every interactive click, keypress, filter toggle, and submit.
- **Adversarial Failures:** Dead click with no visual change for `> 400ms`; spinner replacing the whole screen instead of the affected region; double-submit triggered by impatient re-clicks during a silent wait.
- **Positive Fix:** Optimistically paint local/derived updates immediately, render shape-matched skeletons past `150-400ms`, disable duplicate submit while showing progress text, and stream partial results.

### 2. Fitts's Law
- **Source:** `https://lawsofux.com/fittss-law/` | Category: Theory | Tags: usability, time, proximity
- **Origin:** Paul Fitts (1954). Showed motor acquisition time depends on distance to the target divided inversely by target size (speed-accuracy trade-off).
- **Definition & Why:** The time to acquire a target is a function of the distance to and size of the target. Small, distant, or tightly packed controls inflate error rates, especially under coarse finger touch.
- **Takeaways:**
  - Size touch targets generously so users hit them accurately on the first tap.
  - Keep ample spacing between adjacent interactive targets to prevent mis-taps.
  - Place task-related targets close to the user's current attention area or thumb zone (bottom sheet/bar on mobile, pinned edges/corners on desktop).
- **Measurable Pass Bar:** Touch/coarse targets `>= 44x44px` (`>= 48x48px` ideal for primary thumb actions); fine-pointer targets `>= 24x24px`; spacing between adjacent hit targets `>= 8px`; primary submit/confirm button sits directly adjacent to the final form control or inside the thumb reach zone on `390x844`.
- **Adversarial Failures:** Tiny `16px` icon close/delete buttons; destructive `Delete` placed `2px` beside `Save`; primary mobile CTA stranded at the top-right corner of a tall viewport.
- **Positive Fix:** Expand hit areas with padding or pseudo-elements, separate destructive actions spatially from primary ones, and pin primary mobile actions in a bottom safe-area bar.

### 3. Parkinson's Law
- **Source:** `https://lawsofux.com/parkinsons-law/` | Category: Theory | Tags: research
- **Origin:** Cyril Northcote Parkinson (1955 essay in *The Economist*; book 1958).
- **Definition & Why:** Any task inflates to fill all available time. Open-ended forms, excessive manual entry, and bloated steps invite procrastination and abandonment.
- **Takeaways:**
  - Constrain task duration to what users expect it will take (or less).
  - Beat the user's expected completion time to elevate perceived quality.
  - Use autofill, saved defaults, and smart pre-population so critical forms (checkout, booking, sign-up) finish fast without task inflation.
- **Measurable Pass Bar:** Every standard identity/address/payment/search input carries semantic `autocomplete` and `inputmode` attributes; zero redundant re-entry of data the system already knows; core checkout/onboarding tasks finish in `< 60s` with zero unnecessary optional fields on the critical path.
- **Adversarial Failures:** Asking a signed-in user to re-type their email or city; missing `autocomplete="email"` / `name="zip"`; multi-page wizard where optional bio fields block completion.
- **Positive Fix:** Pre-fill known account fields, add `autocomplete` and `enterkeyhint`, separate optional preferences out of the completion gate, and offer one-tap defaults.

### 4. Flow
- **Source:** `https://lawsofux.com/flow/` | Category: Psychology | Tags: usability, focus, time
- **Origin:** Mihály Csíkszentmihalyi (1975).
- **Definition & Why:** The mental state of energized focus, full involvement, and enjoyment during an activity. Flow balances task challenge with user skill: too hard induces frustration; too easy induces boredom.
- **Takeaways:**
  - Match task difficulty to user skill and keep controls proportional to the task.
  - Provide immediate, unambiguous feedback showing what action succeeded and what changed.
  - Optimize responsiveness and strip unnecessary friction so features remain discoverable without breaking immersion.
- **Measurable Pass Bar:** Multi-step work (pan/filter/inspect/save loop) preserves scroll position, focus, map camera, and filter selections; zero surprise modal interruptions, forced full-page reloads, or unrequested upsell popovers during active task execution.
- **Adversarial Failures:** Clicking Back from a detail page wipes scroll position and filters; opening a paywall modal mid-typing; resetting the map camera whenever a style or filter toggles.
- **Positive Fix:** Sync reversible state to URL/router history, keep background views mounted (`RouterStack` / tabs), provide inline feedback instead of blocking alerts, and support keyboard shortcuts for repeated expert loops.

---

## Lane 2: Choice Architecture & Complexity Ownership

### 5. Hick's Law
- **Source:** `https://lawsofux.com/hicks-law/` | Category: Theory | Tags: usability, cognitive load, complexity, time
- **Origin:** William Edmund Hick (1952) & Ray Hyman (1953). Reaction time grows logarithmically with stimulus count and complexity: `RT = a + b log2(n)`.
- **Definition & Why:** The time to make a decision increases with the number and complexity of choices. Every extra stimulus demands interpretation time and working-memory capacity.
- **Takeaways:**
  - Minimize choices when response speed is critical.
  - Break complex tasks into smaller sequential steps to lower cognitive load.
  - Highlight recommended options so hesitant users have a confident default.
  - Use progressive onboarding instead of dumping every feature upfront (e.g., Slack's Slackbot first action; Apple TV remote offloading complexity onto screen menus).
  - Caveat: keep enough specificity so options never simplify into vague abstraction.
- **Article Insights (`UX Psychology: Google Search`, 2020):** Keep entry screens singularly focused (auto-focused input, predictive autocomplete to save keystrokes and decisions); defer advanced filtering to the results screen once intent exists.
- **Measurable Pass Bar:** Entry view presents `1` primary job and `<= 2` top-level CTAs; each onboarding step asks `1` decision; recommended/default choice is clearly marked when `>= 3` options compete.
- **Adversarial Failures:** Dense 12-control filter bar shown before the user runs a search; hero with 4 competing buttons of equal weight; onboarding wall exposing every power feature simultaneously.
- **Positive Fix:** Funnel entry to one clear action (search/start), defer secondary filters until after results render, pre-select sensible defaults, and split long configuration flows into focused steps.

### 6. Choice Overload
- **Source:** `https://lawsofux.com/choice-overload/` | Category: Theory | Tags: usability, cognitive load, complexity, time
- **Origin:** Alvin Toffler (1970, *Future Shock*; closely tied to Paradox of Choice and Hick's Law).
- **Definition & Why:** People get overwhelmed and stall when presented with too many options, hurting decision confidence and overall product satisfaction.
- **Takeaways:**
  - Too many options degrade decision quality and overall sentiment.
  - When comparison is required, provide clean side-by-side comparison matrices (e.g., pricing tiers with aligned attributes).
  - Prioritize featured content up front and offer search/filtering tools to narrow choices immediately.
- **Measurable Pass Bar:** Pricing/plan comparisons show `<= 4` aligned tiers side by side with clear feature diffs and one recommended option; dropdowns/lists with `> 10` choices include inline search/filtering or quick-pick chips.
- **Adversarial Failures:** Flat unsearchable `<select>` with 250 Texas cities; 6+ pricing cards with inconsistent row labels; homepage carousel dumping 20 equal-priority features.
- **Positive Fix:** Add searchable comboboxes for large enumerations, promote 3-5 top quick picks, align side-by-side comparison tables across identical rows, and surface a curated default first.

### 7. Occam's Razor
- **Source:** `https://lawsofux.com/occams-razor/` | Category: Theory | Tags: research
- **Origin:** William of Ockham (c. 1287-1347, *lex parsimoniae*: "Entities must not be multiplied beyond necessity").
- **Definition & Why:** Among competing solutions that work equally well, select the one with the fewest assumptions and moving parts.
- **Takeaways:**
  - Prevent complexity up front rather than polishing it later.
  - Evaluate every UI element and remove any that do not serve the user's goal.
  - Treat a screen as complete only when no more elements can be removed without losing function.
- **Article Insights (`Designing with Occam's Razor`, 2017):** Ask "What is the minimum amount of UI that lets the content be found and understood?" Beware decorative animations or offscreen menus that add friction under the guise of enhancement. Pair Dieter Rams ("as little design as possible") with Antoine de Saint-Exupéry ("nothing left to take away") during ruthless critique passes.
- **Measurable Pass Bar:** Every visible button, badge, border, divider, and tooltip traces to an active user goal; zero duplicated controls, zero dead links/tabs, zero decorative chrome competing with data.
- **Adversarial Failures:** Double card borders nested inside bordered panels; three different buttons on one screen navigating to the same destination; ornate hero graphics pushing core data below the fold.
- **Positive Fix:** Delete redundant wrappers and duplicate actions, flatten nested containers, and keep only elements that advance the task or clarify state.

### 8. Tesler's Law
- **Source:** `https://lawsofux.com/teslers-law/` | Category: Theory | Tags: complexity
- **Origin:** Larry Tesler (mid-1980s, Xerox PARC & Apple). Also called the *Law of Conservation of Complexity*.
- **Definition & Why:** Every system has irreducible core complexity that cannot be removed; it can only be borne by the **engineers** or dumped onto the **users**. Tesler argued spending an extra engineering week beats wasting a minute for a million users.
- **Takeaways:**
  - Absorb inherent complexity in design and engineering rather than pushing it onto users.
  - Design for real, occasionally irrational humans rather than an idealized rational actor.
  - Keep guidance contextual inside the workflow (tooltips, inline hints) instead of isolating it in docs.
  - Avoid over-simplifying into opaque abstraction where users lose control.
- **Article Insights (`Tesler's Law`, 2024, 2nd Ed. Ch. 9):**
  - Classic system absorption: pre-filled `From` / autocomplete `To`, Smart Compose/Reply, shipping inheriting billing address, Apple Pay one-tap checkout, Amazon Go zero-checkout.
  - **Intent-based interfaces (AI/NLP):** Letting users state outcomes in natural language collapses power-user barriers while keeping structured controls accessible.
  - **Complexity Bias** (Hilary H. Farris & Russell Revlin, 1989): Humans mistakenly equate complex rules with intelligence or rigor and over-engineer simple problems. Treat a baroque flow as a signal the underlying problem is under-understood.
  - Pair with **progressive disclosure** (dropdowns, accordions, drawers) to keep default views calm without removing depth.
- **Measurable Pass Bar:** Zero screens asking users to compute, look up, copy-paste IDs, or manually reformat values the backend or client can derive automatically; progressive disclosure hides advanced controls behind one labeled trigger.
- **Adversarial Failures:** Requiring a slug or internal ID instead of venue name search; forcing users to manually enter date math (`2025-12-01` to `2026-11-30`) when they want "Last 12 months"; exposing raw schema/filter syntax by default; redundant billing + shipping entry.
- **Positive Fix:** Accept names/natural intent and resolve canonical IDs server-side, provide smart presets (`12M`, `YoY`, `Austin`), inherit matching fields automatically, and disclose advanced filters on demand.

### 9. Pareto Principle
- **Source:** `https://lawsofux.com/pareto-principle/` | Category: Theory | Tags: research
- **Origin:** Vilfredo Pareto (economic 80/20 observation).
- **Definition & Why:** Roughly 80% of effects come from 20% of causes. Effort spent uniformly across rare edge settings starves the vital flows users hit every day.
- **Takeaways:**
  - Inputs and outcomes are asymmetrically distributed.
  - Focus primary UI prominence, latency budgets, and testing depth on the vital 20% of workflows delivering 80% of user value.
- **Measurable Pass Bar:** The top 20% core actions sit one click/tap away at highest visual hierarchy and pass strict `< 400ms` latency; rare admin/edge actions live inside secondary menus or account settings without crowding primary chrome.
- **Adversarial Failures:** Burying core Search/Map/Save behind 3 clicks while giving CSV encoding options or rare legal flags top-bar real estate; spending E2E budget on obscure settings while core conversion flows go untested.
- **Positive Fix:** Rank actions by real usage frequency, promote the top 20% to primary slots, move the long tail to secondary disclosures, and anchor adversarial demos on the vital journeys first.

---

## Lane 3: Working Memory & Cognitive Load

### 10. Cognitive Load
- **Source:** `https://lawsofux.com/cognitive-load/` | Category: Psychology | Tags: psychology, cognitive load, attention, memory
- **Origin:** John Sweller (1988, "Cognitive load during problem solving: Effects on learning"; 1994, "Cognitive Load Theory, Learning Difficulty, and Instructional Design").
- **Definition & Why:** Total mental resources required to understand and operate an interface. Distinguish **intrinsic load** (effort inherent to the user's real goal) from **extraneous load** (distracting, unclear, or gratuitous UI that wastes finite capacity).
- **Takeaways:**
  - Exceeding working capacity causes missed details, slower tasks, and abandonment.
  - Minimize extraneous load relentlessly so mental energy goes strictly to intrinsic task reasoning.
- **Article Insights (`Design Principles for Reducing Cognitive Load`, 2015):**
  - 3 root causes: **too many choices**, **too much thought required**, **lack of clarity**.
  - 7 reducers: (1) avoid unnecessary elements (without sacrificing clarity), (2) leverage common design patterns, (3) eliminate unnecessary tasks via defaults/prior input, (4) minimize choices, (5) **display choices as one complete group** (splitting options hides alternatives and causes users to mistake visible items for the full set), (6) strive for readability (not bare legibility), (7) **accompany non-universal icons with text labels** (only universally standard icons like close, print, play/pause, reply stand alone).
- **Measurable Pass Bar:** Zero auto-rotating sliders/carousels; zero ambiguous unlabeled icons outside universally standard glyphs (`X`, print, play/pause, search); every choice set displayed together as one visible group or explicitly labeled "+N more".
- **Adversarial Failures:** Unlabeled mystery toolbar icons requiring hover-guessing; splitting plan/filter choices across two unrelated panels; dense walls of low-contrast prose.
- **Positive Fix:** Add crisp text labels beside custom icons, group complete choice sets together, remove gratuitous motion/flourish, and enforce readable measure (`<= 65ch`) and leading (`1.5-1.6`).

### 11. Working Memory
- **Source:** `https://lawsofux.com/working-memory/` | Category: Psychology | Tags: psychology, attention, memory
- **Origin:** Miller, Galanter & Pribram (1960); Atkinson & Shiffrin (1968 short-term store).
- **Definition & Why:** Temporary cognitive store holding **4-7 chunks** for **20-30 seconds** before fading. Humans excel at **recognition** and struggle with **recall**.
- **Takeaways:**
  - Treat every screen transition as a memory hazard: carry critical context forward automatically.
  - Favor recognition over recall: breadcrumbs, visited-link styling, active filter chips, and comparison tables showing items side by side.
  - Put memory burden on the system, never on the user.
- **Article Insights (`UX Psychology: Google Search`, 2020):** Always keep the user's original search query visible on the results page so they never forget what they asked while scanning options.
- **Measurable Pass Bar:** Search query, active filters, date window, selected entity name, and step context remain visibly echoed across results, detail views, checkout, and Back navigation; visited/selected states are visually distinct; comparison requires zero tab-hopping to memorize numbers.
- **Adversarial Failures:** Clicking a result hides the query and filters; opening Checkout hides what plan/price/billing interval you clicked; multi-step onboarding hides earlier picks; errors clear user input.
- **Positive Fix:** Render persistent filter/query chips and breadcrumbs, summarize prior selections in confirm/checkout screens, preserve form drafts on error, and mark visited/active items clearly.

### 12. Miller's Law
- **Source:** `https://lawsofux.com/millers-law/` | Category: Theory | Tags: usability, cognitive load, memory
- **Origin:** George A. Miller (1956, *The Magical Number Seven, Plus or Minus Two*). Note Nelson Cowan's later work refining pure unchunked memory closer to ~4 items.
- **Definition & Why:** Immediate memory holds ~7 (+/- 2) chunks of information (refined to ~4 chunks in Nelson Cowan's 2001 research), while absolute judgment of unidimensional stimuli caps near ~7 levels; chunking packs richer information into each chunk.
- **Takeaways:**
  - **Do NOT use "7" to cap navigation menus or strip needed functionality.** (Explicit anti-cargo-cult warning reinforced in `The Psychology of Design`, 2018.)
  - Organize complex or dense content into scannable chunks instead of flat long runs.
- **Measurable Pass Bar:** Zero flat ungrouped lists of `> 9` controls/KPIs/fields without subheadings, visual dividers, or progressive grouping; zero crippled menus arbitrarily hiding essential items solely to hit 7.
- **Adversarial Failures:** 18 flat metrics stacked in one ungrouped card; 14-field single-section form with zero section headers; hiding a core tab in "More..." just to force 7 items.
- **Positive Fix:** Partition dense data (like Bloomberg-style financial views) into labeled 3-5 item chunks with clear typographic hierarchy while keeping full power accessible.

### 13. Chunking
- **Source:** `https://lawsofux.com/chunking/` | Category: Psychology | Tags: psychology, cognitive load, attention, memory
- **Origin:** George A. Miller (1956); tightly paired with Miller's Law.
- **Definition & Why:** Breaking an information set into meaningful units and grouping related units visually so users scan, match against goals, and absorb dense data rapidly (e.g., formatted phone numbers vs 10 bare digits).
- **Takeaways:**
  - Distinct visual clusters let scanners skip straight to goal-relevant content.
  - Modules, whitespace, hairline rules, and hierarchy expose underlying relationships.
- **Measurable Pass Bar:** Formatted identifiers/numbers (`$1,234,567`, `(512) 555-0199`, `2026-02`); body paragraphs `<= 3-4` lines; analytics pages organized into scannable semantic modules (Summary KPIs -> Chart -> Breakdown -> Detail Table).
- **Adversarial Failures:** Raw unformatted numbers/IDs (`1234567890`, raw ISO timestamps); unbroken prose walls; flat un-separated table metadata running together.
- **Positive Fix:** Format numbers, currencies, phone numbers, and dates with `Intl.*`; insert clear module headings and vertical rhythm between semantic groups; summarize top takeaways above raw rows.

---

## Lane 4: Visual Perception, Grouping & Salience

### 14. Law of Proximity
- **Source:** `https://lawsofux.com/law-of-proximity/` | Category: Theory | Tags: gestalt, proximity
- **Origin:** Gestalt psychologists (early 20th century, organized under Prägnanz).
- **Definition & Why:** Objects placed close together are perceived as related and sharing functionality. Spacing encodes structure without needing extra borders.
- **Takeaways:**
  - Use tighter spacing inside a group and visibly wider spacing between groups to accelerate scanning (like Google Search result clusters).
- **Measurable Pass Bar:** Intra-group gap (e.g., label-to-input, title-to-metadata) is `< 0.75x` (target `<= 0.5x`) of the inter-group gap (field-to-field, card-to-card).
- **Adversarial Failures:** Equal `16px` margin between labels, inputs, and separate sections so labels float ambiguously halfway between two fields; crowded action buttons blending into unrelated text.
- **Positive Fix:** Tighten intra-group spacing (`4-8px`) and widen inter-group spacing (`16-32px`) using the design system's spacing scale.

### 15. Law of Common Region
- **Source:** `https://lawsofux.com/law-of-common-region/` | Category: Theory | Tags: gestalt, proximity
- **Origin:** Gestalt grouping principle (Stephen Palmer, 1992 extension of Gestalt principles).
- **Definition & Why:** Elements sharing a clearly bounded area (background tint, surface shift, or hairline border) are instantly parsed as one group.
- **Takeaways:**
  - Borders and subtle background fills create unambiguous structural grouping.
  - Prefer restrained surface shifts over heavy box-inside-box borders.
- **Measurable Pass Bar:** Distinct functional sections (KPI card, filter bar, destructive danger zone, chart panel) occupy clean single-level regions; zero redundant 3-layer nested borders fighting for dominance.
- **Adversarial Failures:** Danger-zone delete button sitting unprotected inside the same plain container as profile save; unrelated sidebar widgets bleeding together with no surface or rule separation.
- **Positive Fix:** Use one subtle surface token (`bg-surface` / `bg-surface-raised`) or single `1px` receding alpha hairline per logical region; isolate destructive actions in their own marked region.

### 16. Law of Similarity
- **Source:** `https://lawsofux.com/law-of-similarity/` | Category: Theory | Tags: gestalt
- **Origin:** Gestalt principles of grouping.
- **Definition & Why:** Visually similar elements (color, shape, size, orientation, motion) are perceived as belonging to the same category and sharing behavior.
- **Takeaways:**
  - Keep identical interactive controls styled identically across every route.
  - Visually differentiate links and navigation controls from inert body text and static badges.
- **Measurable Pass Bar:** Static category chips never look identical to clickable buttons/filters; links carry distinct color/underline/affordance vs body text; primary/secondary buttons keep uniform styling across desktop, mobile, and routes.
- **Adversarial Failures:** Non-clickable status pill styled identically to a filter toggle button (users rage-click it); inline links indistinguishable from plain prose; inconsistent destructive colors (red on one page, purple on another).
- **Positive Fix:** Reserve accent/underline/interactive hover tokens strictly for actionable elements; keep static badges flat and muted; share design-system variants globally.

### 17. Law of Uniform Connectedness
- **Source:** `https://lawsofux.com/law-of-uniform-connectedness/` | Category: Theory | Tags: gestalt, proximity
- **Origin:** Gestalt principles of grouping (Palmer & Rock, 1994).
- **Definition & Why:** Elements visually connected by lines, arrows, tracks, or enclosing frames read as more strongly related than unconnected items, overriding proximity alone.
- **Takeaways:**
  - Connect related controls or sequential steps with borders, connectors, tracks, or shared frames (e.g., stepper lines, segmented control tracks, Google featured-snippet borders).
- **Measurable Pass Bar:** Multi-step progress bars, linked parent/child controls (e.g., active tab indicator attached to its panel), chart legends-to-series, and map-pin-to-preview states visibly connect.
- **Adversarial Failures:** Active tab floating disconnected from the panel it controls; multi-step wizard dots with no connecting progression track; floating popover lacking arrow/anchor connection to its trigger.
- **Positive Fix:** Add shared segmented tracks, active tab underlines touching panel borders, stepper connectors, and trigger-anchored `transform-origin` overlays.

### 18. Law of Prägnanz
- **Source:** `https://lawsofux.com/law-of-pr%C3%A4gnanz/` | Category: Theory | Tags: gestalt, complexity
- **Origin:** Max Wertheimer (1910, railroad/marquee light insight; core Gestalt principle of "good figure" / simplicity).
- **Definition & Why:** People interpret ambiguous or complex visuals as the simplest possible unified shape to minimize cognitive effort.
- **Takeaways:**
  - Simple, clean geometry is faster to parse and easier to remember than noisy ornate shapes.
  - Complex overlapping visuals trigger confusion and visual fatigue.
- **Measurable Pass Bar:** Charts, map styles, icons, and diagrams use clean simple geometry, restrained color series, and quiet background linework so signal (data/pins) pops over base chrome.
- **Adversarial Failures:** Map basemap cluttered with harsh building outlines/ramps competing with venue pins; rainbow 12-series pie chart; noisy gradient blobs behind body text reducing legibility.
- **Positive Fix:** Muted base layers behind vivid foreground data, bar/line charts over pie charts for comparisons, simple uniform-stroke icons, and clean orthogonal alignments.

### 19. Von Restorff Effect
- **Source:** `https://lawsofux.com/von-restorff-effect/` | Category: Theory | Tags: attention, cognitive bias
- **Origin:** Hedwig von Restorff (1933). Also called the *Isolation Effect*.
- **Definition & Why:** Among multiple similar items, the one visually distinct item is most likely to be noticed and remembered.
- **Takeaways:**
  - Reserve strong contrast and emphasis for the single key action or critical datum on a view.
  - Exercise restraint: emphasizing everything cancels isolation and triggers banner blindness.
  - Never rely solely on color to isolate (protects color-vision deficiency and low vision).
  - Respect `prefers-reduced-motion` when using motion to signal salience.
- **Measurable Pass Bar:** At most `1` high-emphasis primary-fill button per viewport/section; critical anomalies/errors pair color + icon + text label; secondary and tertiary actions step down clearly.
- **Adversarial Failures:** 4 solid purple primary buttons competing in the same header/card; error state shown only via a red border with no icon or message; "Recommended" tier visually indistinguishable from sibling tiers.
- **Positive Fix:** Demote secondary actions to outline/ghost variants, anchor one clear primary CTA per view, and pair semantic color with icon + copy.

### 20. Selective Attention
- **Source:** `https://lawsofux.com/selective-attention/` | Category: Psychology | Tags: psychology, attention, cognitive bias
- **Origin:** Colin Cherry (1953 Cocktail Party Effect), Donald Broadbent (1958 Filter Theory), Anne Treisman (1960 Attenuation Model), Deutsch & Deutsch (1963), Daniel Kahneman (1973 capacity model).
- **Definition & Why:** Humans filter out non-goal stimuli to focus scarce attention. Two classic UI failures follow:
  - **Banner Blindness:** Users subconsciously ignore anything styled like an ad or sitting in traditional ad slots.
  - **Change Blindness:** Users miss critical state updates when changes occur away from focus or simultaneously with competing animations.
- **Takeaways:**
  - Never style real product notices or key features like promotional banners.
  - Avoid simultaneous competing visual updates; draw clear local cues where state actually changed.
- **Measurable Pass Bar:** Functional status changes (saved, filter applied, error, paywall unlocked) announce near the acted-upon control or in a predictable live region (`aria-live`); zero vital info hidden in ad-shaped top ribbons or side rails; zero competing simultaneous transitions.
- **Adversarial Failures:** Important billing/trial notice styled like a loud marketing strip that users instantly dismiss/ignore; clicking "Filter" updates a distant badge across the screen with zero local indicator; silent background refresh changing numbers mid-read.
- **Positive Fix:** Place inline feedback directly adjacent to the trigger, use restrained native chrome for alerts, announce changes with `aria-live="polite"`, and avoid flashy distracting chrome.

### 21. Aesthetic-Usability Effect
- **Source:** `https://lawsofux.com/aesthetic-usability-effect/` | Category: Theory | Tags: usability, research
- **Origin:** Masaaki Kurosu & Kaori Kashimura (1995, Hitachi Design Center, 26 ATM UI variants, 252 participants).
- **Definition & Why:** Users perceive polished, attractive interfaces as easier to use and forgive minor glitches, which creates a **dangerous testing trap**: pretty visuals mask real usability bugs during demos and reviews.
- **Takeaways:**
  - Invest in crisp visual craft because it generates positive affect and initial trust.
  - **Never let beauty substitute for task completion testing.** Look past clean typography and shadows to verify the task actually works under adversarial input, keyboard, mobile, and error states.
- **Measurable Pass Bar:** Both visual craft AND end-to-end task completion pass independently; every demo records raw failure metrics (time, mis-clicks, dead controls, errors) regardless of visual polish.
- **Adversarial Failures:** Approving a slick dashboard whose filter resets on reload, whose modal drops focus, or whose primary empty state is unactionable because "it looks clean."
- **Positive Fix:** Grade functionality, latency, and error recovery strictly before visual polish; celebrate craft only after functional friction is zero.

---

## Lane 5: Mental Models, Active Onboarding & Input Resilience

### 22. Jakob's Law
- **Source:** `https://lawsofux.com/jakobs-law/` | Category: Theory | Tags: usability, mental model
- **Origin:** Jakob Nielsen (2000).
- **Definition & Why:** Users spend most of their time on other products and expect yours to behave the same way.
- **Takeaways:**
  - Transfer familiar conventions (search bar top/center, `Esc` closes overlays, `Back` restores list, cart/account top-right, standard form controls) so users focus on their goal instead of learning custom mechanics.
  - During major redesigns, soften mental-model discordance with opt-in transitions or temporary fallback (e.g., YouTube's 2017 opt-in redesign vs Snapchat's 2018 forced break).
- **Article Insights (`Familiar vs Novel`, 2024):** Breaking familiarity IS justified when: (1) competitive differentiation is the explicit goal (Arc sidebar browser), (2) disruptive technology unlocks a better paradigm (Perplexity intent search), or (3) exploration/storytelling is the outcome (Sculpting Harmony). Validate every novel pattern with live user testing so novelty never harms usability.
- **Measurable Pass Bar:** Standard keyboard/mouse/touch semantics (`Esc`, `Enter`, `Tab`, `Cmd/Ctrl+K`, browser `Back`, pinch-zoom, pull-to-refresh) behave conventionally; any novel interaction explicitly earns its cost via higher task speed or clear differentiation.
- **Adversarial Failures:** Clicking `Back` exits the whole app instead of closing a detail view; `Enter` inside a form does nothing; custom scroll hijacking; unconventional icons replacing "Settings" or "Search".
- **Positive Fix:** Follow OS/web/mobile conventions by default; reserve novelty for genuine product advantage and verify it against real task speed.

### 23. Mental Model
- **Source:** `https://lawsofux.com/mental-model/` | Category: Psychology | Tags: psychology, usability, mental model
- **Origin:** Kenneth Craik (1943, *The Nature of Explanation*).
- **Definition & Why:** Users hold a compressed internal model of how a system works and apply it to predict outcomes. When product terminology or behavior diverges from that model (**mental-model discordance**), users make errors and lose trust.
- **Takeaways:**
  - Align labels, flows, and data concepts with the user's real-world domain vocabulary (not backend database column names).
  - Verify mental models with real research (interviews, contextual inquiry, journey mapping).
- **Measurable Pass Bar:** UI copy uses domain language (`Sales`, `Watchlist`, `Missing data`) rather than internal jargon (`receipt_row_null`, `RPC`, `entitlement_tier_id`); state transitions match expectation (deleting removes from list and confirms undo/restore window; `$0` sales stays distinct from `unavailable` / `locked` / `empty`).
- **Adversarial Failures:** Showing `$0` when an API failed or period is missing (destroys trust in the data model); calling a saved search a "Filter Predicate Payload"; sign-out leaving private data visible on Back.
- **Positive Fix:** Name states honestly and consistently across UI/API/docs, align navigation hierarchy to user jobs, and never lie about data availability or irreversibility.

### 24. Paradox of the Active User
- **Source:** `https://lawsofux.com/paradox-of-the-active-user/` | Category: Theory | Tags: research, paradox
- **Origin:** John M. Carroll & Mary Beth Rosson (1987, IBM User Interface Institute).
- **Definition & Why:** Users skip manuals and tutorials to start real tasks immediately, even at the cost of hitting preventable errors.
- **Takeaways:**
  - Design for immediate doing, never upfront reading.
  - Embed lightweight contextual guidance right where users work (inline hints, tooltips, empty-state actions) across every entry path.
- **Article Insights (`Onboarding for Active Users`, 2024):** Sequential overlay "product tours" block active users and get blindly dismissed. Prefer: (1) contextual tooltips at point of need, (2) progressive onboarding revealing advanced controls after one consequence-free first action (Slackbot), and (3) optional interactive "getting started" checklists/templates inside real workspace state (Notion).
- **Measurable Pass Bar:** Zero blocking carousel/tooltip product tours before first real interaction; a fresh user completes their first meaningful action within `30s` with zero docs opened; contextual help sits adjacent to complex metrics/filters.
- **Adversarial Failures:** 5-step modal walkthrough blocking the map on first load; empty screen saying "Read our documentation to get started"; cryptic metric acronyms (`YoY`, `T12M`, `MB`) with zero inline definition.
- **Positive Fix:** Drop users into live real data immediately, replace blocking tours with dismissible contextual cues and short inline metric tooltips, and make empty states directly actionable.

### 25. Postel's Law
- **Source:** `https://lawsofux.com/postels-law/` | Category: Theory | Tags: complexity
- **Origin:** Jon Postel (TCP/Internet Robustness Principle).
- **Definition & Why:** "Be liberal in what you accept, and conservative in what you send." Humans type messy input; systems should normalize predictable variations cleanly and emit strict, canonical, reliable output.
- **Takeaways:**
  - Tolerate reasonable formatting variations in inputs (whitespace, casing, currency symbols, hyphens, punctuation) while enforcing clear boundaries and strict normalized output.
  - Provide helpful feedback when an input genuinely cannot be parsed.
- **Measurable Pass Bar:** Search trims leading/trailing spaces and handles mixed case/accents/apostrophes; currency/numeric inputs strip `$`, `,`, and spaces cleanly; phone/ZIP/date inputs accept common separators; API/URL outputs stay strictly canonical and normalized.
- **Adversarial Failures:** Searching `"  Austin  "` returns zero results; typing `"$100,000"` in a min-sales input throws a red validation error; failing sign-in because of trailing whitespace from mobile autofill; emitting inconsistent URLs or raw `NaN`.
- **Positive Fix:** Trim and normalize on parse/blur, accept flexible human syntax, show the canonical parsed interpretation clearly, and explain exact expected bounds on real invalid values.

---

## Lane 6: Journey Arc, Memory Biases & Ethics

### 26. Peak-End Rule
- **Source:** `https://lawsofux.com/peak-end-rule/` | Category: Theory | Tags: cognitive bias, memory
- **Origin:** Daniel Kahneman, Barbara Fredrickson, Charles Schreiber & Donald Redelmeier (1993 cold-water trial; 1996/2003 colonoscopy studies).
- **Definition & Why:** People judge an experience mainly by the average of how they felt at its **emotional peak** (best or worst moment) and its **end**, rather than the total duration or average of every moment. Negative peaks dominate memory.
- **Takeaways:**
  - Craft the moments of highest value/stress (first insight, high-stakes send/payment, save confirmation, checkout complete) and the final moments carefully.
  - Defuse stressful peaks and mitigate negative peaks (waits, errors, 404s) proactively.
- **Article Insights (`Peak-End Rule`, 2020):**
  - **Negative wait-time peak triad (Uber Express POOL):** Defeat wait frustration with (1) *idleness aversion* (lightweight engaging visual), (2) *operational transparency* (explain what is happening and why), and (3) *goal-gradient* (clear ETA/step progress).
  - **High-stakes reassurance (Mailchimp):** Warm confirmation right before an irreversible action plus clear celebratory completion confirmation.
  - **404/Error recovery:** Convert dead-end negative peaks into helpful, empathetic recovery routes (never raw stack traces or blank screens).
  - **Journey Mapping:** Define *Lens* (persona + scenario + expectations), *Experience* (phases + actions + mindset + continuous emotion line), and *Insights* (opportunities + owners + outcome metrics).
- **Measurable Pass Bar:** Every core journey ends with an explicit confirmation and logical next step; every wait `> 1s` explains what is running; every 404/500/offline/payment-decline state provides plain-language cause + one-click recovery; zero raw stack traces or dead ends.
- **Adversarial Failures:** Checkout succeeds and dumps user on a blank page or unchanged button; declining card drops user back to step 1 with wiped form; 404 shows bare text with zero search/home link.
- **Positive Fix:** Show clear receipt/unlocked state after payment, preserve context on failure with specific retry guidance, and give every error screen a direct escape route.

### 27. Goal-Gradient Effect
- **Source:** `https://lawsofux.com/goal-gradient-effect/` | Category: Theory | Tags: proximity, progress
- **Origin:** Clark Hull (1932, 1934 animal goal-gradient experiments); Kivetz, Urminsky & Zheng (2006 human purchase acceleration & illusory progress).
- **Definition & Why:** Motivation and effort accelerate as perceived proximity to a goal increases.
- **Takeaways:**
  - Indicate progress explicitly throughout multi-step journeys (`Step 2 of 4`, completion percentage, filled progress track).
  - Give users an immediate head start (endowed progress, e.g., pre-completed account step) where honest and accurate.
- **Measurable Pass Bar:** Every multi-step flow (`>= 2` steps) displays exact current position and total steps remaining (updated cleanly without layout jump); honest endowed progress reflects completed steps accurately.
- **Adversarial Failures:** Unbounded wizard with only a "Next" button (no step indicator, no finish line); step count silently grows mid-flow from "3 steps" to "5 steps".
- **Positive Fix:** Show a deterministic `Step X of N` header or smooth progress bar with honest remaining work before the user commits.

### 28. Zeigarnik Effect
- **Source:** `https://lawsofux.com/zeigarnik-effect/` | Category: Theory | Tags: progress, memory
- **Origin:** Bluma Wulfovna Zeigarnik (1920s, Berlin School / Vygotsky Circle).
- **Definition & Why:** Incomplete or interrupted tasks stay active in memory far more persistently than completed ones.
- **Takeaways:**
  - Provide clear signifiers of remaining content or unfinished setup (partial card previews, checklist progress, unsaved-change indicators).
  - Use progress states to invite natural completion without nagging.
- **Measurable Pass Bar:** Partially completed multi-step flows or drafts persist and show one calm resume cue; long horizontal/vertical scrolls signal more content below/beside; unsaved/unsynced edits visibly surface status until committed.
- **Adversarial Failures:** Closing a drawer loses half-filled form silently; horizontal pill rail clips the next option at an exact border edge with zero peek/fade signifier; offline unsynced edit looks identical to synced state.
- **Positive Fix:** Persist drafts locally, show clear sync/saved status, peek or fade scrollable overflow rails, and display honest completion checklists without harassing modals.

### 29. Serial Position Effect
- **Source:** `https://lawsofux.com/serial-position-effect/` | Category: Theory | Tags: cognitive bias, memory
- **Origin:** Hermann Ebbinghaus (memory curve: **primacy effect** on first items + **recency effect** on last items).
- **Definition & Why:** Users remember and locate the **first** and **last** items in a list or navigation bar far better than items buried in the middle.
- **Takeaways:**
  - Place highest-priority navigation destinations at the far left (first) and far right (last) of bars/tabs.
  - Tuck lower-frequency items into the middle of long sequences.
- **Measurable Pass Bar:** Primary navigation bars, mobile bottom tab bars, and action strips anchor core entry/home first and high-value conversion/account/exit last, with secondary destinations in the middle.
- **Adversarial Failures:** Primary daily action buried at slot 3 of 5 while "About" or "Help" occupies slot 1 or 5; key takeaway sentence buried in paragraph 3 of a dense block.
- **Positive Fix:** Place Home/Map/Search first and Account/Primary Action last in tab/nav rails; lead summaries with the headline finding and close with the CTA.

### 30. Cognitive Bias (incl. Ethics)
- **Source:** `https://lawsofux.com/cognitive-bias/` | Category: Psychology | Tags: cognitive bias, memory
- **Origin:** Amos Tversky & Daniel Kahneman (1972 heuristics & systematic deviations from rational choice theory).
- **Definition & Why:** Mental shortcuts conserve effort but introduce systematic distortions (confirmation bias, anchoring, loss aversion, framing, complexity bias, status-quo bias).
- **Takeaways:**
  - Recognize internal biases during design reviews to prevent distorted reasoning, unfair defaults, or misleading presentation.
  - Pair quantitative metrics with qualitative user evidence to counter confirmation bias.
- **Article Insights (`The Psychology of Design`, 2018 - Ethics):**
  - Psychology can either **augment user goals** or **exploit attention** for profit (dark patterns, infinite scroll hooks, guilt-trip cancel flows, fake urgency, hidden fees).
  - Always check what should NOT be built, and measure **meaningful user outcomes** rather than raw time-on-site/addiction metrics.
- **Measurable Pass Bar:** Zero dark patterns (no pre-checked hidden add-ons, no confirm-shaming copy, no hidden cancel links, no fake scarcity/timers, no ambiguous price anchoring); data visualizations show unbiased baselines (zero-origin bars, clear time windows, distinct missing vs zero states).
- **Adversarial Failures:** Truncated bar-chart Y-axis exaggerating tiny revenue deltas; "No, I hate saving money" cancel copy; burying Cancel Subscription 4 menus deep while Upgrade sits on every header; framing a missing month as `$0` decline.
- **Positive Fix:** Use honest neutral labels and zero-based bar axes, make opt-in explicit and cancellation as clear as sign-up, disclose renewal terms upfront, and celebrate real completed tasks over dwell time.
