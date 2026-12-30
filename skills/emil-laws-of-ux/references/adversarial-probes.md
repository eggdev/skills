# Adversarial Personas, Live Browser Probes & Recurring Demo Playbook

Load this file during Steps 2 and 5 of `emil-laws-of-ux`.

## 1. Three Adversarial Persona Scripts

Run each scoped journey through all three lenses so aesthetic polish never masks usability failure.

### Persona A: Cold Active Visitor (`Paradox of the Active User`, `Hick's Law`, `Peak-End`)
1. Open the entry URL in a fresh, empty session at `1440x900`.
2. Skip every paragraph of marketing copy, tooltips, and optional tutorials.
3. Measure time from navigation start to **first real value** (target `< 30s`) and count clicks/taps required.
4. Immediately click the most visually prominent button (`Von Restorff`). Does it lead to the core task, or to a surprise wall/ad/tour?
5. Record whether any blocking onboarding overlay appears before real data or action.

### Persona B: One-Thumb Mobile Operator (`Fitts's Law`, `Flow`, `Serial Position`, `Zeigarnik`)
1. Open at `390x844` with coarse touch emulation (`hasTouch: true, isMobile: true`).
2. Run `runLawsOfUxProbe()` on every screen and inspect every target `< 44x44px` and every adjacent gap `< 8px`.
3. Verify primary actions sit in comfortable lower-thumb reach (bottom bar / sticky sheet CTA), while destructive buttons keep safe distance from `Save`/`Continue`.
4. Check horizontal pill rails and vertical scrollable cards for peek/fade signifiers (`Zeigarnik`).
5. Trigger soft keyboard focus simulation (input focus + `>= 16px` font size check to stop iOS zoom) and verify submit stays visible above the keyboard fold.

### Persona C: Messy-Input & Recovery Skeptic (`Postel's Law`, `Working Memory`, `Tesler's Law`, `Doherty`)
1. Run the Postel messy-input matrix below against every search, filter, and form input.
2. Double-click the primary submit button rapidly to check idempotency and instant `< 400ms` pending feedback.
3. Navigate from search/list -> detail -> action, then click browser **Back**, **Forward**, and **Hard Reload**. Verify query, filters, scroll position, and selected item survive without recall effort.
4. Visit an invalid URL (`/nonexistent-laws-ux-check`) and simulate offline/slow response (throttling `Slow 3G` or aborting one request on dev/local) to verify negative-peak recovery copy and zero `$0`-for-missing lies.
5. On `dev`/`local` only (never `prod`), inspect sign-out and cancellation paths: confirm cancel is as easy to find as subscribe (`Cognitive Bias` ethics check) and sign-out clears private cached state cleanly.

## 2. Postel's Law Messy-Input Matrix

| Field Type | Test Input | Expected Resilient Behavior |
| --- | --- | --- |
| Search box | `"  Austin  "` (leading/trailing spaces) | Trims whitespace and returns Austin results |
| Search box | `"UCHIKO"` / `"cafe"` / `"O'Brien"` | Case-insensitive and diacritic/apostrophe tolerant |
| Search box | Unknown typo `"auustin"` | Shows clear empty state + suggestion or easy reset, never crash |
| Money / number | `"$1,250,000"` or `"1 250"` | Parses cleanly as `1250000` / `1250` or explains exact bounds |
| Phone / ZIP | `"(512) 555-0199"` / `"78701-1234"` | Normalizes delimiters cleanly; sets `autocomplete` + `inputmode` |
| Email | `"  user+tag@example.com "` | Trims spaces; accepts `+` subaddressing |
| Date range | Natural preset vs custom paste | Offers quick presets (`Last 12M`, `YoY`) so users skip manual date math |
| Submit action | Rapid double-click within `150ms` | Disables/dedupes cleanly; shows pending state in `< 400ms`; executes once |

## 3. Browser Probe Script (`runLawsOfUxProbe`)

Inject this self-contained function via Playwright `page.evaluate(runLawsOfUxProbe)` or `agent-browser eval` on every audited step at both `1440x900` and `390x844`. Treat numeric hits as triage signals to confirm visually in the screenshot, never blind pass/fail decrees. When `cls` is `null` (`clsSupported: false`), the engine does not support `layout-shift` observation (for example, WebKit); record CLS as `UNVERIFIED`, never `0` or pass.

```js
async () => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const coarse = vw <= 480 || window.matchMedia('(pointer: coarse)').matches;
  const minTarget = coarse ? 44 : 24;

  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw)) {
      return false;
    }
    for (let cur = el; cur; cur = cur.parentElement) {
      if (cur.hidden || cur.inert || cur.getAttribute('aria-hidden') === 'true') return false;
      const style = window.getComputedStyle(cur);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.contentVisibility === 'hidden' ||
        Number(style.opacity) === 0
      ) {
        return false;
      }
    }
    return true;
  };

  const labelOf = (el) =>
    (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('placeholder') || el.tagName)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 48);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
  const parseRgba = (value) => {
    if (!colorCtx || !value || value === 'transparent') return [0, 0, 0, 0];
    colorCtx.clearRect(0, 0, 1, 1);
    colorCtx.fillStyle = 'rgba(0, 0, 0, 0)';
    colorCtx.fillStyle = value;
    colorCtx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = colorCtx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const relativeLuminance = ([r, g, b]) => {
    const ch = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };
  const effectiveSurfaceRgba = (el) => {
    for (let cur = el.parentElement; cur; cur = cur.parentElement) {
      const rgba = parseRgba(window.getComputedStyle(cur).backgroundColor);
      if (rgba[3] >= 0.85) return rgba;
    }
    return [255, 255, 255, 1];
  };

  const interactive = [...document.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"]')]
    .filter((el) => isVisible(el) && !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true');

  const rects = interactive.map((el) => ({ el, r: el.getBoundingClientRect(), label: labelOf(el) }));

  // Lane 1: Fitts's Law (target size + adjacent/touching spacing + focus-to-CTA distance)
  const smallTargets = rects
    .filter(({ r }) => r.width < minTarget || r.height < minTarget)
    .map(({ r, label }) => ({ label, w: Math.round(r.width), h: Math.round(r.height), min: minTarget }));

  const crowdedPairs = [];
  const seenPairs = new Set();
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      if (rects[i].el.contains(rects[j].el) || rects[j].el.contains(rects[i].el)) continue;
      const a = rects[i].r;
      const b = rects[j].r;
      const vOverlap = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
      const hOverlap = Math.min(a.right, b.right) > Math.max(a.left, b.left);
      let gapPx = null;
      if (vOverlap) {
        const dx = Math.max(0, b.left - a.right, a.left - b.right);
        if (dx < 8) gapPx = Math.round(dx);
      }
      if (hOverlap) {
        const dy = Math.max(0, b.top - a.bottom, a.top - b.bottom);
        if (dy < 8) gapPx = gapPx === null ? Math.round(dy) : Math.min(gapPx, Math.round(dy));
      }
      if (gapPx !== null) {
        const key = `${i}:${j}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          crowdedPairs.push({ a: rects[i].label, b: rects[j].label, gapPx });
        }
      }
    }
  }

  const centerOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const focusedEl = document.activeElement instanceof HTMLElement && isVisible(document.activeElement)
    ? document.activeElement
    : null;
  const isSubmitControl = (el) =>
    (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) &&
    el.type === 'submit' &&
    !el.disabled &&
    !el.matches(':disabled') &&
    el.getAttribute('aria-disabled') !== 'true' &&
    isVisible(el);
  const submitScope = focusedEl && focusedEl.closest('form') ? focusedEl.closest('form') : document;
  const primarySubmit = [...submitScope.querySelectorAll('button, input')].find(isSubmitControl) || null;
  const focusToSubmitPx = focusedEl && primarySubmit
    ? (() => {
        const fc = centerOf(focusedEl.getBoundingClientRect());
        const sc = centerOf(primarySubmit.getBoundingClientRect());
        return Math.round(Math.hypot(sc.x - fc.x, sc.y - fc.y));
      })()
    : null;

  // Lane 1: Parkinson's / Tesler's (repeat inputs missing autocomplete, small touch input font)
  const inputsMissingAutocomplete = [];
  const smallFontInputs = [];
  for (const el of document.querySelectorAll('input, textarea, select')) {
    if (!isVisible(el)) continue;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (['hidden', 'checkbox', 'radio', 'range', 'button', 'submit'].includes(type)) continue;
    const fs = parseFloat(window.getComputedStyle(el).fontSize);
    if (coarse && fs < 16) smallFontInputs.push({ label: labelOf(el), fontSize: fs });
    const nameHint = `${el.getAttribute('name') || ''} ${el.getAttribute('id') || ''} ${type}`.toLowerCase();
    if (/(email|tel|phone|name|zip|postal|address|password|city|state|country|card)/.test(nameHint) && !el.getAttribute('autocomplete')) {
      inputsMissingAutocomplete.push({ label: labelOf(el), type });
    }
  }

  // Lane 2 & 3: Hick's / Choice Overload / Cognitive Load
  const ungroupedLargeLists = [...document.querySelectorAll('ul, ol, [role="listbox"], [role="menu"], select')]
    .filter(isVisible)
    .map((list) => {
      const items = list.tagName === 'SELECT'
        ? list.querySelectorAll('option').length
        : list.querySelectorAll(':scope > li, :scope > [role="option"], :scope > [role="menuitem"]').length;
      const groups = list.querySelectorAll('optgroup, [role="group"], [role="separator"]').length;
      return { tag: list.tagName, items, groups, label: labelOf(list) };
    })
    .filter((x) => x.items > 9 && x.groups === 0);

  const iconOnlyButtons = interactive
    .filter((el) => el.tagName === 'BUTTON' || el.getAttribute('role') === 'button')
    .filter((el) => el.querySelector('svg') && !(el.textContent || '').trim())
    .map((el) => ({ label: el.getAttribute('aria-label') || '(NO ARIA LABEL)' }));

  // Lane 4: Gestalt Proximity across wrapper-per-field, label[for], wrapping label, and aria-labelledby
  const getLabelRect = (labelEl, controlEl) => {
    if (!labelEl.contains(controlEl)) return labelEl.getBoundingClientRect();
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    const includeRect = (r) => {
      if (!(r.width > 0 && r.height > 0)) return;
      if (r.left < left) left = r.left;
      if (r.top < top) top = r.top;
      if (r.right > right) right = r.right;
      if (r.bottom > bottom) bottom = r.bottom;
    };
    const walker = document.createTreeWalker(labelEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const range = document.createRange();
    let node = walker.nextNode();
    while (node) {
      if (node !== controlEl && !controlEl.contains(node)) {
        if (node.nodeType === Node.TEXT_NODE && (node.nodeValue || '').trim().length > 0) {
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) includeRect(r);
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          !node.contains(controlEl) &&
          (node.tagName === 'IMG' || node.tagName === 'SVG' || node.tagName === 'svg')
        ) {
          includeRect(node.getBoundingClientRect());
        }
      }
      node = walker.nextNode();
    }
    if (!Number.isFinite(left)) return null;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };
  const labelPairs = [];
  const pairedControls = new Set();
  const addPair = (labelEl, controlEl) => {
    if (!labelEl || !controlEl || pairedControls.has(controlEl)) return;
    if (!isVisible(labelEl) || !isVisible(controlEl)) return;
    const lr = getLabelRect(labelEl, controlEl);
    if (!lr) return;
    const tr = controlEl.getBoundingClientRect();
    const hOverlap = Math.min(lr.right, tr.right) > Math.max(lr.left, tr.left);
    const stacked = hOverlap && (tr.top >= lr.bottom - 2 || lr.top >= tr.bottom - 2);
    if (!stacked) return;
    pairedControls.add(controlEl);
    labelPairs.push({
      container: controlEl.closest('form, fieldset, [role="form"]') || document.body,
      label: labelOf(labelEl),
      groupLeft: Math.min(lr.left, tr.left),
      groupRight: Math.max(lr.right, tr.right),
      groupTop: Math.min(lr.top, tr.top),
      groupBottom: Math.max(lr.bottom, tr.bottom),
      intraGap: Math.max(0, tr.top - lr.bottom, lr.top - tr.bottom),
    });
  };
  for (const label of document.querySelectorAll('label')) {
    const forId = label.getAttribute('for');
    if (forId) {
      addPair(label, document.getElementById(forId));
    } else {
      addPair(label, label.querySelector('input, select, textarea'));
    }
  }
  for (const control of document.querySelectorAll('[aria-labelledby]')) {
    const ids = (control.getAttribute('aria-labelledby') || '').trim().split(/\s+/).filter(Boolean);
    if (ids.length > 0) addPair(document.getElementById(ids[0]), control);
  }
  const byContainer = new Map();
  for (const pair of labelPairs) {
    const bucket = byContainer.get(pair.container) || [];
    bucket.push(pair);
    byContainer.set(pair.container, bucket);
  }
  const proximityViolations = [];
  for (const bucket of byContainer.values()) {
    for (const curr of bucket) {
      let prev = null;
      for (const candidate of bucket) {
        if (candidate === curr) continue;
        const colOverlap = Math.min(candidate.groupRight, curr.groupRight) > Math.max(candidate.groupLeft, curr.groupLeft);
        if (!colOverlap) continue;
        if (candidate.groupBottom <= curr.groupTop + 2) {
          if (!prev || candidate.groupBottom > prev.groupBottom) prev = candidate;
        }
      }
      if (!prev) continue;
      const interGap = curr.groupTop - prev.groupBottom;
      if (interGap > 0 && curr.intraGap >= interGap * 0.75) {
        proximityViolations.push({ label: curr.label, labelGap: Math.round(curr.intraGap), prevGap: Math.round(interGap) });
      }
    }
  }

  // Lane 4: Von Restorff (high-emphasis solid buttons, normalizing rgb/hsl/oklch/display-p3 via canvas)
  const solidButtons = rects.filter(({ el }) => {
    if (el.tagName !== 'BUTTON' && el.getAttribute('role') !== 'button') return false;
    const rgba = parseRgba(window.getComputedStyle(el).backgroundColor);
    if (rgba[3] < 0.85) return false;
    const [r, g, b] = rgba;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat > 45) return true;
    const btnLum = relativeLuminance(rgba);
    const surfaceLum = relativeLuminance(effectiveSurfaceRgba(el));
    return Math.abs(btnLum - surfaceLum) > 0.45;
  }).map(({ label, r }) => ({ label, y: Math.round(r.top) }));

  // Lane 4/6: Selective Attention & Motion distractions
  const infiniteAnimations = document
    .getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length;

  // CLS via buffered PerformanceObserver using Web Vitals session windows.
  // Returns { clsSupported: false, cls: null } on engines without layout-shift support (e.g., WebKit).
  const clsSupported =
    typeof PerformanceObserver !== 'undefined' &&
    Array.isArray(PerformanceObserver.supportedEntryTypes) &&
    PerformanceObserver.supportedEntryTypes.includes('layout-shift');
  const cls = await new Promise((resolve) => {
    if (!clsSupported) {
      resolve(null);
      return;
    }
    const entries = [];
    let finished = false;
    const obs = new PerformanceObserver((list) => {
      entries.push(...list.getEntries());
    });
    const finish = () => {
      if (finished) return;
      finished = true;
      entries.push(...obs.takeRecords());
      obs.disconnect();
      const valid = entries
        .filter((e) => !e.hadRecentInput)
        .sort((a, b) => a.startTime - b.startTime);
      let maxWindow = 0;
      let windowValue = 0;
      let windowStart = 0;
      let prevStart = 0;
      for (const e of valid) {
        if (windowValue > 0 && e.startTime - prevStart <= 1000 && e.startTime - windowStart <= 5000) {
          windowValue += e.value;
        } else {
          windowValue = e.value;
          windowStart = e.startTime;
        }
        prevStart = e.startTime;
        if (windowValue > maxWindow) maxWindow = windowValue;
      }
      resolve(Number(maxWindow.toFixed(4)));
    };
    try {
      obs.observe({ type: 'layout-shift', buffered: true });
    } catch {
      resolve(null);
      return;
    }
    requestAnimationFrame(() => setTimeout(finish, 0));
  });

  const headingCount = document.querySelectorAll('h1').length;
  const horizontalOverflow = document.documentElement.scrollWidth > vw + 1;

  return {
    viewport: { vw, vh, coarse },
    interactiveCount: interactive.length,
    headingCount,
    clsSupported: cls !== null,
    cls,
    horizontalOverflow,
    fitts: { smallTargets: smallTargets.slice(0, 20), smallTargetCount: smallTargets.length, crowdedPairs: crowdedPairs.slice(0, 15), focusToSubmitPx },
    forms: { inputsMissingAutocomplete, smallFontInputs },
    choices: { ungroupedLargeLists, iconOnlyButtons: iconOnlyButtons.slice(0, 20), iconOnlyCount: iconOnlyButtons.length },
    gestalt: { proximityViolations: proximityViolations.slice(0, 15) },
    salience: { accentSolidButtonCount: solidButtons.length, accentSolidButtons: solidButtons.slice(0, 10) },
    attention: { infiniteAnimations },
  };
}
```

### Doherty Latency Helper (`< 400ms` Action-to-Feedback)

Measure real user-perceived response time using Playwright's Node monotonic clock (`performance.now()`) after `click({ trial: true })` completes actionability checks (so animation/stability wait time is excluded and cross-document navigations never subtract timestamps from different documents). Assert that `feedbackPredicate` transitions from `false` before the click to `true` after it (never matching pre-existing text like `"Idle"` or throwing on a hidden earlier node):

```js
async function measureDohertyFeedback(page, triggerLocator, feedbackPredicate, arg) {
  await triggerLocator.click({ trial: true });
  const alreadyTrue = await page.evaluate(feedbackPredicate, arg);
  if (alreadyTrue) {
    throw new Error('feedbackPredicate was already true before action; check for a distinct post-action state');
  }
  const t0 = performance.now();
  await triggerLocator.click({ noWaitAfter: true });
  const deadline = t0 + 5000;
  while (true) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) {
      throw new Error('Timed out waiting for feedbackPredicate within 5000ms');
    }
    try {
      await page.waitForFunction(feedbackPredicate, arg, { polling: 'raf', timeout: remaining });
      break;
    } catch (err) {
      const msg = String(err?.message || err);
      const isNavContextError =
        msg.includes('Execution context was destroyed') ||
        msg.includes('Cannot find context with specified id') ||
        msg.includes('Execution context is not available');
      if (!isNavContextError || performance.now() >= deadline) throw err;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  const ms = Math.round(performance.now() - t0);
  return { ms, pass: ms <= 400 };
}
```

## 4. Recurring Adversarial Demo Playbook

To keep the product clean continuously before and after launch:

1. **Read-Only Production Patrol (`prod-safe`, weekly or daily):**
   - Run `emil-laws-of-ux prod-safe` against the live production URL on key public journeys (home -> search -> venue/detail -> pricing -> 404).
   - Store timestamped JSON probe outputs outside the repo (`~/.local/share/delivery/ux-audits/<app>/<date>.json`) and diff `smallTargetCount`, `accentSolidButtonCount`, `cls`, `dohertyMs`, and `ungroupedLargeLists` against the prior run.
   - Zero production writes, zero Stripe charges, zero fake account spam.
2. **Full Mutating Demo (`dev` / Preview / Local Stack, pre-release or weekly):**
   - Run `emil-laws-of-ux` against a seeded isolated stack with disposable fixtures covering sign-up, onboarding, core create/edit/delete, offline/error recovery, checkout cancel/decline/retry, and sign-out clean wipe.
   - Clean up every disposable account and fixture in `finally`.
3. **Scheduling:** Pair with `/schedule` (cron) or a CI workflow job to post new `BLOCKER` or `FRICTION` regressions as issues with screenshots and probe diffs.
