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

Inject this self-contained function via Playwright `page.evaluate(runLawsOfUxProbe)` or `agent-browser eval` on every audited step at both `1440x900` and `390x844`. Treat numeric hits as triage signals to confirm visually in the screenshot, never blind pass/fail decrees.

```js
() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const coarse = vw <= 480 || window.matchMedia('(pointer: coarse)').matches;
  const minTarget = coarse ? 44 : 24;

  const isVisible = (el) => {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < vh && rect.left < vw;
  };

  const labelOf = (el) =>
    (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('placeholder') || el.tagName)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 48);

  const interactive = [...document.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"]')]
    .filter((el) => isVisible(el) && !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true');

  const rects = interactive.map((el) => ({ el, r: el.getBoundingClientRect(), label: labelOf(el) }));

  // Lane 1: Fitts's Law (target size + adjacent spacing + focus-to-CTA distance)
  const smallTargets = rects
    .filter(({ r }) => r.width < minTarget || r.height < minTarget)
    .map(({ r, label }) => ({ label, w: Math.round(r.width), h: Math.round(r.height), min: minTarget }));

  const crowdedPairs = [];
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const a = rects[i].r;
      const b = rects[j].r;
      const dx = Math.max(0, b.left - a.right, a.left - b.right);
      const dy = Math.max(0, b.top - a.bottom, a.top - b.bottom);
      if (dy === 0 && dx > 0 && dx < 8) {
        crowdedPairs.push({ a: rects[i].label, b: rects[j].label, gapPx: Math.round(dx) });
      } else if (dx === 0 && dy > 0 && dy < 8) {
        crowdedPairs.push({ a: rects[i].label, b: rects[j].label, gapPx: Math.round(dy) });
      }
    }
  }

  const centerOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const focusedEl = document.activeElement instanceof HTMLElement && isVisible(document.activeElement)
    ? document.activeElement
    : null;
  const primarySubmit = document.querySelector('button[type="submit"], input[type="submit"]');
  const focusToSubmitPx = focusedEl && primarySubmit && isVisible(primarySubmit)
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

  // Lane 4: Gestalt Proximity (label-to-input vs input-to-next-label)
  const proximityViolations = [];
  for (const label of document.querySelectorAll('label[for]')) {
    if (!isVisible(label)) continue;
    const target = document.getElementById(label.getAttribute('for'));
    if (!target || !isVisible(target)) continue;
    const lr = label.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const labelGap = Math.max(0, tr.top - lr.bottom);
    const prev = label.previousElementSibling;
    if (prev && isVisible(prev)) {
      const pr = prev.getBoundingClientRect();
      const prevGap = Math.max(0, lr.top - pr.bottom);
      if (prevGap > 0 && labelGap >= prevGap * 0.75) {
        proximityViolations.push({ label: labelOf(label), labelGap: Math.round(labelGap), prevGap: Math.round(prevGap) });
      }
    }
  }

  // Lane 4: Von Restorff (multiple strong solid-filled buttons competing in one viewport)
  const solidButtons = rects.filter(({ el }) => {
    if (el.tagName !== 'BUTTON' && el.getAttribute('role') !== 'button') return false;
    const bg = window.getComputedStyle(el).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return false;
    const [_, r, g, b, a = '1'] = m;
    if (Number(a) < 0.85) return false;
    const sat = Math.max(+r, +g, +b) - Math.min(+r, +g, +b);
    return sat > 45;
  }).map(({ label, r }) => ({ label, y: Math.round(r.top) }));

  // Lane 4/6: Selective Attention & Motion distractions
  const infiniteAnimations = document
    .getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length;

  const headingCount = document.querySelectorAll('h1').length;
  const clsEntries = performance.getEntriesByType?.('layout-shift') || [];
  const cls = Number(clsEntries.filter((e) => !e.hadRecentInput).reduce((s, e) => s + e.value, 0).toFixed(4));
  const horizontalOverflow = document.documentElement.scrollWidth > vw + 1;

  return {
    viewport: { vw, vh, coarse },
    interactiveCount: interactive.length,
    headingCount,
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

Measure real user-perceived response time from pointer click or submit until the DOM shows feedback (optimistic update, `aria-busy="true"`, skeleton, dialog, toast, or URL change):

```js
async function measureDohertyFeedback(page, action, feedbackSelector) {
  const start = Date.now();
  await action();
  await page.locator(feedbackSelector).first().waitFor({ state: 'visible', timeout: 5000 });
  const ms = Date.now() - start;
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
