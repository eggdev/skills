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

  const resolveCssLen = (tok, axisSize) => {
    if (!tok || tok === 'auto') return null;
    if (tok.endsWith('%')) return (parseFloat(tok) / 100) * axisSize;
    const n = parseFloat(tok);
    return Number.isFinite(n) ? n : null;
  };
  const REPLACED_TAGS = new Set([
    'IMG', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'CANVAS',
    'VIDEO', 'AUDIO', 'IFRAME', 'OBJECT', 'EMBED', 'METER', 'PROGRESS',
  ]);
  const isTransformable = (el, st) => {
    if (st.display === 'contents' || st.display === 'table-column' || st.display === 'table-column-group') {
      return false;
    }
    if (st.display === 'inline') {
      if (el.namespaceURI === 'http://www.w3.org/2000/svg') return true;
      return REPLACED_TAGS.has(el.tagName);
    }
    return true;
  };
  const forcesFlatGrouping = (st) =>
    st.overflowX !== 'visible' ||
    st.overflowY !== 'visible' ||
    Number(st.opacity) < 1 ||
    Boolean(st.filter && st.filter !== 'none') ||
    Boolean((st.backdropFilter && st.backdropFilter !== 'none') || (st.webkitBackdropFilter && st.webkitBackdropFilter !== 'none')) ||
    Boolean(st.clipPath && st.clipPath !== 'none') ||
    Boolean((st.maskImage && st.maskImage !== 'none') || (st.webkitMaskImage && st.webkitMaskImage !== 'none')) ||
    Boolean(st.mixBlendMode && st.mixBlendMode !== 'normal') ||
    st.isolation === 'isolate' ||
    Boolean(st.clip && st.clip !== 'auto' && (st.position === 'absolute' || st.position === 'fixed'));
  const establishesContainingBlock = (style, forPos, cur, pendingEl) => {
    if (forPos !== 'absolute' && forPos !== 'fixed') return true;
    if (forPos === 'absolute' && pendingEl instanceof HTMLElement && pendingEl.offsetParent !== null) {
      return pendingEl.offsetParent === cur;
    }
    if (forPos === 'absolute' && style.position !== 'static') return true;
    const canTransform = isTransformable(cur, style);
    return (
      (canTransform && style.transform && style.transform !== 'none') ||
      (canTransform && style.translate && style.translate !== 'none') ||
      (canTransform && style.rotate && style.rotate !== 'none') ||
      (canTransform && style.scale && style.scale !== 'none') ||
      (canTransform && style.offsetPath && style.offsetPath !== 'none') ||
      (style.perspective && style.perspective !== 'none') ||
      (style.filter && style.filter !== 'none') ||
      (style.backdropFilter && style.backdropFilter !== 'none') ||
      style.contentVisibility === 'auto' ||
      /\b(paint|layout|strict|content)\b/.test(style.contain || '') ||
      (canTransform && /\b(transform|translate|rotate|scale|offset-path)\b/.test(style.willChange || '')) ||
      /\b(perspective|filter|backdrop-filter|contain)\b/.test(style.willChange || '')
    );
  };
  const OVERFLOW_IGNORED_DISPLAY = new Set([
    'inline',
    'table-row',
    'table-row-group',
    'table-header-group',
    'table-footer-group',
    'table-column',
    'table-column-group',
  ]);
  const linearMatrixOf = (el) => {
    const chain = [];
    for (let c = el; c && c.nodeType === 1; c = c.parentElement) chain.push(c);
    chain.reverse();
    let m = new DOMMatrix();
    let parentPreserves3D = false;
    for (const node of chain) {
      const st = window.getComputedStyle(node);
      if (st.display === 'contents') continue;
      if (!parentPreserves3D) {
        m = new DOMMatrix([m.a, m.b, m.c, m.d, 0, 0]);
      }
      const canTransform = isTransformable(node, st);
      if (canTransform) {
        if (st.rotate && st.rotate !== 'none') {
          const parts = st.rotate.trim().split(/\s+/);
          const toDeg = (tok) => {
            const n = parseFloat(tok);
            if (!Number.isFinite(n)) return 0;
            if (tok.endsWith('rad')) return (n * 180) / Math.PI;
            if (tok.endsWith('turn')) return n * 360;
            if (tok.endsWith('grad')) return n * 0.9;
            return n;
          };
          if (parts.length === 1) {
            m = m.rotate(toDeg(parts[0]));
          } else if (parts.length === 2) {
            const axis = parts[0].toLowerCase();
            const deg = toDeg(parts[1]);
            if (axis === 'x') m = m.rotateAxisAngle(1, 0, 0, deg);
            else if (axis === 'y') m = m.rotateAxisAngle(0, 1, 0, deg);
            else m = m.rotate(deg);
          } else if (parts.length >= 4) {
            m = m.rotateAxisAngle(parseFloat(parts[0]) || 0, parseFloat(parts[1]) || 0, parseFloat(parts[2]) || 0, toDeg(parts[3]));
          }
        }
        if (st.scale && st.scale !== 'none') {
          const parts = st.scale.trim().split(/\s+/);
          const parseScale = (tok) => {
            const n = parseFloat(tok);
            if (!Number.isFinite(n)) return 1;
            return tok.endsWith('%') ? n / 100 : n;
          };
          const sx = parseScale(parts[0]);
          const sy = parts.length >= 2 ? parseScale(parts[1]) : sx;
          const sz = parts.length >= 3 ? parseScale(parts[2]) : 1;
          m = m.scale(sx, sy, sz);
        }
        if (st.transform && st.transform !== 'none') {
          try {
            m = m.multiply(new DOMMatrix(st.transform));
          } catch {}
        }
      }
      parentPreserves3D = canTransform && st.transformStyle === 'preserve-3d' && !forcesFlatGrouping(st);
    }
    return new DOMMatrix([m.a, m.b, m.c, m.d, 0, 0]);
  };
  const clipRectToAncestors = (rect, startEl) => {
    let left = rect.left;
    let top = rect.top;
    let right = rect.right;
    let bottom = rect.bottom;
    let pendingPos = 'static';
    let pendingEl = null;
    for (let cur = startEl; cur && cur !== document.body && cur !== document.documentElement; cur = cur.parentElement) {
      const style = window.getComputedStyle(cur);
      if (style.display === 'contents') continue;
      const cr = cur.getBoundingClientRect();
      const isCB = establishesContainingBlock(style, pendingPos, cur, pendingEl);
      if (isCB) {
        if (
          !OVERFLOW_IGNORED_DISPLAY.has(style.display) &&
          (style.overflowX !== 'visible' || style.overflowY !== 'visible')
        ) {
          const ow = cur instanceof HTMLElement && cur.offsetWidth > 0 ? cur.offsetWidth : cr.width;
          const oh = cur instanceof HTMLElement && cur.offsetHeight > 0 ? cur.offsetHeight : cr.height;
          const rawBt = parseFloat(style.borderTopWidth) || 0;
          const rawBr = parseFloat(style.borderRightWidth) || 0;
          const rawBb = parseFloat(style.borderBottomWidth) || 0;
          const rawBl = parseFloat(style.borderLeftWidth) || 0;
          const useClientX = cur instanceof HTMLElement && cur.clientWidth > 0 && style.overflowX !== 'clip';
          const useClientY = cur instanceof HTMLElement && cur.clientHeight > 0 && style.overflowY !== 'clip';
          const localPadL = useClientX ? cur.clientLeft : rawBl;
          const localPadR = useClientX ? localPadL + cur.clientWidth : ow - rawBr;
          const localPadT = useClientY ? cur.clientTop : rawBt;
          const localPadB = useClientY ? localPadT + cur.clientHeight : oh - rawBb;
          const ocm =
            style.overflowX === 'clip' && style.overflowY === 'clip'
              ? String(style.overflowClipMargin || '').trim()
              : '';
          const ocmBox = ocm.includes('content-box')
            ? 'content-box'
            : ocm.includes('border-box')
              ? 'border-box'
              : 'padding-box';
          const ocmPx = ocm ? (parseFloat(ocm.replace(/content-box|padding-box|border-box/g, '').trim()) || 0) : 0;
          let lx0 = 0;
          let lx1 = ow;
          let ly0 = 0;
          let ly1 = oh;
          if (style.overflowX !== 'visible') {
            if (ocm) {
              const pl = parseFloat(style.paddingLeft) || 0;
              const pr = parseFloat(style.paddingRight) || 0;
              const xMin = ocmBox === 'border-box' ? 0 : ocmBox === 'content-box' ? localPadL + pl : localPadL;
              const xMax = ocmBox === 'border-box' ? ow : ocmBox === 'content-box' ? localPadR - pr : localPadR;
              lx0 = xMin - ocmPx;
              lx1 = xMax + ocmPx;
            } else {
              lx0 = localPadL;
              lx1 = localPadR;
            }
          }
          if (style.overflowY !== 'visible') {
            if (ocm) {
              const pt = parseFloat(style.paddingTop) || 0;
              const pb = parseFloat(style.paddingBottom) || 0;
              const yMin = ocmBox === 'border-box' ? 0 : ocmBox === 'content-box' ? localPadT + pt : localPadT;
              const yMax = ocmBox === 'border-box' ? oh : ocmBox === 'content-box' ? localPadB - pb : localPadB;
              ly0 = yMin - ocmPx;
              ly1 = yMax + ocmPx;
            } else {
              ly0 = localPadT;
              ly1 = localPadB;
            }
          }
          const m = linearMatrixOf(cur);
          const pt = (x, y) => ({ x: m.a * x + m.c * y, y: m.b * x + m.d * y });
          const bPts = [pt(0, 0), pt(ow, 0), pt(ow, oh), pt(0, oh)];
          const cPts = [pt(lx0, ly0), pt(lx1, ly0), pt(lx1, ly1), pt(lx0, ly1)];
          const bMinX = Math.min(...bPts.map((q) => q.x));
          const bMaxX = Math.max(...bPts.map((q) => q.x));
          const bMinY = Math.min(...bPts.map((q) => q.y));
          const bMaxY = Math.max(...bPts.map((q) => q.y));
          const cMinX = Math.min(...cPts.map((q) => q.x));
          const cMaxX = Math.max(...cPts.map((q) => q.x));
          const cMinY = Math.min(...cPts.map((q) => q.y));
          const cMaxY = Math.max(...cPts.map((q) => q.y));
          const kx = bMaxX > bMinX ? cr.width / (bMaxX - bMinX) : 1;
          const ky = bMaxY > bMinY ? cr.height / (bMaxY - bMinY) : 1;
          const mappedLeft = cr.left + (cMinX - bMinX) * kx;
          const mappedRight = cr.left + (cMaxX - bMinX) * kx;
          const mappedTop = cr.top + (cMinY - bMinY) * ky;
          const mappedBottom = cr.top + (cMaxY - bMinY) * ky;
          if (style.overflowX !== 'visible' && style.overflowY !== 'visible') {
            left = Math.max(left, mappedLeft);
            right = Math.min(right, mappedRight);
            top = Math.max(top, mappedTop);
            bottom = Math.min(bottom, mappedBottom);
          } else if (style.overflowX !== 'visible') {
            if (Math.abs(m.b) > Math.abs(m.a)) {
              top = Math.max(top, mappedTop);
              bottom = Math.min(bottom, mappedBottom);
            } else {
              left = Math.max(left, mappedLeft);
              right = Math.min(right, mappedRight);
            }
          } else {
            if (Math.abs(m.c) > Math.abs(m.d)) {
              left = Math.max(left, mappedLeft);
              right = Math.min(right, mappedRight);
            } else {
              top = Math.max(top, mappedTop);
              bottom = Math.min(bottom, mappedBottom);
            }
          }
        }
        pendingPos = style.position;
        pendingEl = cur;
      }
      if (style.clip && style.clip !== 'auto' && (style.position === 'absolute' || style.position === 'fixed')) {
        const m = style.clip.match(/^rect\(([^)]+)\)$/);
        if (m) {
          const parts = m[1].trim().split(/[\s,]+/).filter(Boolean);
          if (parts.length === 4) {
            const ct = parts[0] === 'auto' ? 0 : parseFloat(parts[0]);
            const crr = parts[1] === 'auto' ? cr.width : parseFloat(parts[1]);
            const cb = parts[2] === 'auto' ? cr.height : parseFloat(parts[2]);
            const cl = parts[3] === 'auto' ? 0 : parseFloat(parts[3]);
            if ([ct, crr, cb, cl].every(Number.isFinite)) {
              left = Math.max(left, cr.left + cl);
              top = Math.max(top, cr.top + ct);
              right = Math.min(right, cr.left + crr);
              bottom = Math.min(bottom, cr.top + cb);
            }
          }
        }
      }
      if (style.clipPath && style.clipPath !== 'none') {
        const cp = style.clipPath.trim();
        const insetM = cp.match(/^inset\(([^)]+)\)/);
        const cpRectM = !insetM && cp.match(/^rect\(([^)]+)\)/);
        const xywhM = !insetM && !cpRectM && cp.match(/^xywh\(([^)]+)\)/);
        if (insetM) {
          const vals = insetM[1].split(/\bround\b/)[0].trim().split(/\s+/).filter(Boolean);
          if (vals.length >= 1 && vals.length <= 4) {
            const tTok = vals[0];
            const rTok = vals.length >= 2 ? vals[1] : vals[0];
            const bTok = vals.length >= 3 ? vals[2] : vals[0];
            const lTok = vals.length === 4 ? vals[3] : rTok;
            const it = resolveCssLen(tTok, cr.height);
            const ir = resolveCssLen(rTok, cr.width);
            const ib = resolveCssLen(bTok, cr.height);
            const il = resolveCssLen(lTok, cr.width);
            if ([it, ir, ib, il].every((v) => v !== null)) {
              left = Math.max(left, cr.left + il);
              top = Math.max(top, cr.top + it);
              right = Math.min(right, cr.right - ir);
              bottom = Math.min(bottom, cr.bottom - ib);
            }
          }
        } else if (cpRectM) {
          const vals = cpRectM[1].split(/\bround\b/)[0].trim().split(/[\s,]+/).filter(Boolean);
          if (vals.length === 4) {
            const rt = vals[0] === 'auto' ? 0 : resolveCssLen(vals[0], cr.height);
            const rr = vals[1] === 'auto' ? cr.width : resolveCssLen(vals[1], cr.width);
            const rb = vals[2] === 'auto' ? cr.height : resolveCssLen(vals[2], cr.height);
            const rl = vals[3] === 'auto' ? 0 : resolveCssLen(vals[3], cr.width);
            if ([rt, rr, rb, rl].every((v) => v !== null)) {
              left = Math.max(left, cr.left + rl);
              top = Math.max(top, cr.top + rt);
              right = Math.min(right, cr.left + rr);
              bottom = Math.min(bottom, cr.top + rb);
            }
          }
        } else if (xywhM) {
          const vals = xywhM[1].split(/\bround\b/)[0].trim().split(/\s+/).filter(Boolean);
          if (vals.length === 4) {
            const ix = resolveCssLen(vals[0], cr.width);
            const iy = resolveCssLen(vals[1], cr.height);
            const iw = resolveCssLen(vals[2], cr.width);
            const ih = resolveCssLen(vals[3], cr.height);
            if ([ix, iy, iw, ih].every((v) => v !== null)) {
              left = Math.max(left, cr.left + ix);
              top = Math.max(top, cr.top + iy);
              right = Math.min(right, cr.left + ix + iw);
              bottom = Math.min(bottom, cr.top + iy + ih);
            }
          }
        } else if (/^circle\(([^)]*)\)/.test(cp)) {
          const radPart = cp.match(/^circle\(([^)]*)\)/)[1].split(/\bat\b/)[0].trim();
          const rad = radPart ? resolveCssLen(radPart, Math.min(cr.width, cr.height) / 2) : null;
          if (rad !== null && rad <= 0.5) return null;
        } else if (/^ellipse\(([^)]*)\)/.test(cp)) {
          const radii = cp.match(/^ellipse\(([^)]*)\)/)[1].split(/\bat\b/)[0].trim().split(/\s+/).filter(Boolean);
          if (radii.length >= 2) {
            const rx = resolveCssLen(radii[0], cr.width / 2);
            const ry = resolveCssLen(radii[1], cr.height / 2);
            if ((rx !== null && rx <= 0.5) || (ry !== null && ry <= 0.5)) return null;
          }
        } else if (/^polygon\(([^)]*)\)/.test(cp)) {
          const rawPts = cp.match(/^polygon\(([^)]*)\)/)[1].split(',').map((s) => s.trim()).filter(Boolean);
          const pts = rawPts[0] === 'nonzero' || rawPts[0] === 'evenodd' ? rawPts.slice(1) : rawPts;
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const pt of pts) {
            const [xTok, yTok] = pt.split(/\s+/);
            const px = resolveCssLen(xTok, cr.width);
            const py = resolveCssLen(yTok, cr.height);
            if (px !== null && py !== null) {
              minX = Math.min(minX, px);
              minY = Math.min(minY, py);
              maxX = Math.max(maxX, px);
              maxY = Math.max(maxY, py);
            }
          }
          if (Number.isFinite(minX)) {
            left = Math.max(left, cr.left + minX);
            top = Math.max(top, cr.top + minY);
            right = Math.min(right, cr.left + maxX);
            bottom = Math.min(bottom, cr.top + maxY);
          }
        }
      }
      if (right - left <= 0.5 || bottom - top <= 0.5) return null;
    }
    if (right - left <= 0.5 || bottom - top <= 0.5) return null;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };

  const visibleRectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw)) {
      return null;
    }
    const selfStyle = window.getComputedStyle(el);
    if (selfStyle.visibility !== 'visible') return null;
    for (let cur = el; cur; cur = cur.parentElement) {
      if (cur.hidden || cur.inert || cur.getAttribute('aria-hidden') === 'true') return null;
      const style = cur === el ? selfStyle : window.getComputedStyle(cur);
      if (
        style.display === 'none' ||
        (cur !== el && style.contentVisibility === 'hidden') ||
        Number(style.opacity) === 0
      ) {
        return null;
      }
    }
    const clipped = clipRectToAncestors(r, el);
    if (!clipped || !(clipped.right > 0 && clipped.bottom > 0 && clipped.left < vw && clipped.top < vh)) {
      return null;
    }
    return clipped;
  };
  const isVisible = (el) => visibleRectOf(el) !== null;

  const isDisabledControl = (el) =>
    el.hasAttribute('disabled') ||
    ('disabled' in el && Boolean(el.disabled)) ||
    (typeof el.matches === 'function' && el.matches(':disabled')) ||
    el.getAttribute('aria-disabled') === 'true';

  const isSelfHidden = (el) => {
    if (el.hidden || el.inert || el.getAttribute('aria-hidden') === 'true') return true;
    const st = window.getComputedStyle(el);
    return st.display === 'none' || st.visibility !== 'visible';
  };

  const isInHiddenTree = (el) => {
    for (let cur = el; cur; cur = cur.parentElement) {
      if (cur.hidden || cur.inert || cur.getAttribute('aria-hidden') === 'true') return true;
      const st = window.getComputedStyle(cur);
      if (
        st.display === 'none' ||
        (cur === el && st.visibility !== 'visible') ||
        (cur !== el && st.contentVisibility === 'hidden')
      ) {
        return true;
      }
    }
    return false;
  };

  const computeAccText = (node, { isRefRoot = false, allowHiddenSubtree = false, inLabelledBy = false, skipEl = null } = {}) => {
    if (!node || node === skipEl) return '';
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.nodeValue || '').replace(/\s+/g, ' ').trim();
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') return '';
    if (!isRefRoot && !allowHiddenSubtree && isSelfHidden(node)) return '';
    if (!inLabelledBy) {
      const ids = (node.getAttribute('aria-labelledby') || '').trim().split(/\s+/).filter(Boolean);
      if (ids.length > 0) {
        const refParts = [];
        for (const id of ids) {
          const ref = document.getElementById(id);
          if (!ref) continue;
          const refText = computeAccText(ref, {
            isRefRoot: true,
            allowHiddenSubtree: allowHiddenSubtree || isInHiddenTree(ref),
            inLabelledBy: true,
            skipEl,
          });
          if (refText) refParts.push(refText);
        }
        const combinedRefs = refParts.join(' ').replace(/\s+/g, ' ').trim();
        if (combinedRefs) return combinedRefs;
      }
    }
    const ariaLabel = (node.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    if (ariaLabel) return ariaLabel;
    if (tag === 'svg') {
      const titleEl = node.querySelector(':scope > title');
      if (titleEl && (allowHiddenSubtree || titleEl.getAttribute('aria-hidden') !== 'true')) {
        const titleText = (titleEl.textContent || '').replace(/\s+/g, ' ').trim();
        if (titleText) return titleText;
      }
      const svgParts = [];
      for (const child of node.childNodes) {
        const ct = computeAccText(child, { isRefRoot: false, allowHiddenSubtree, inLabelledBy, skipEl });
        if (ct) svgParts.push(ct);
      }
      return svgParts.join(' ').replace(/\s+/g, ' ').trim();
    }
    if (tag === 'img' || tag === 'area') {
      return (node.getAttribute('alt') || node.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
    }
    if (node instanceof HTMLInputElement) {
      if (node.type === 'image') {
        return (node.getAttribute('alt') || node.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
      }
      if (['button', 'submit', 'reset'].includes(node.type) || inLabelledBy) {
        if (node.value.trim()) return node.value.replace(/\s+/g, ' ').trim();
      }
    }
    if (node instanceof HTMLTextAreaElement && inLabelledBy && node.value.trim()) {
      return node.value.replace(/\s+/g, ' ').trim();
    }
    if (node instanceof HTMLSelectElement && inLabelledBy) {
      const selText = [...node.selectedOptions]
        .map((o) => (o.textContent || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join(' ');
      if (selText) return selText;
    }
    const childParts = [];
    for (const child of node.childNodes) {
      const ct = computeAccText(child, { isRefRoot: false, allowHiddenSubtree, inLabelledBy, skipEl });
      if (ct) childParts.push(ct);
    }
    const combinedChildren = childParts.join(' ').replace(/\s+/g, ' ').trim();
    if (combinedChildren) return combinedChildren;
    return (node.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
  };

  const accessibleNameOf = (el) => {
    const ids = (el.getAttribute('aria-labelledby') || '').trim().split(/\s+/).filter(Boolean);
    if (ids.length > 0) {
      const refParts = [];
      for (const id of ids) {
        const ref = document.getElementById(id);
        if (!ref) continue;
        const refText = computeAccText(ref, {
          isRefRoot: true,
          allowHiddenSubtree: isInHiddenTree(ref),
          inLabelledBy: true,
        });
        if (refText) refParts.push(refText);
      }
      const combinedRefs = refParts.join(' ').replace(/\s+/g, ' ').trim();
      if (combinedRefs) return combinedRefs;
    }
    const ariaLabel = (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    if (ariaLabel) return ariaLabel;
    if ('labels' in el && el.labels && el.labels.length > 0) {
      const labelParts = [];
      for (const lbl of el.labels) {
        const t = computeAccText(lbl, {
          isRefRoot: true,
          allowHiddenSubtree: isInHiddenTree(lbl),
          inLabelledBy: true,
          skipEl: el,
        });
        if (t) labelParts.push(t);
      }
      const combined = labelParts.join(' ').trim();
      if (combined) return combined;
    }
    return computeAccText(el, { isRefRoot: true, allowHiddenSubtree: false, inLabelledBy: true });
  };

  const labelOf = (el) =>
    (accessibleNameOf(el) || el.getAttribute('placeholder') || el.tagName)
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
      const style = window.getComputedStyle(cur);
      if (style.display === 'contents') continue;
      const rgba = parseRgba(style.backgroundColor);
      if (rgba[3] >= 0.85) return rgba;
    }
    return [255, 255, 255, 1];
  };

  const hasVisibleTextOutsideSvg = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if ((node.nodeValue || '').trim().length > 0) {
        const parent = node.parentElement;
        if (parent && !parent.closest('svg, script, style') && isVisible(parent)) {
          const ps = window.getComputedStyle(parent);
          if (parseRgba(ps.webkitTextFillColor || ps.color)[3] > 0 || parseFloat(ps.webkitTextStrokeWidth) > 0) {
            return true;
          }
        }
      }
      node = walker.nextNode();
    }
    return false;
  };

  const interactive = [];
  const rects = [];
  for (const el of document.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"]')) {
    if (isDisabledControl(el)) continue;
    const r = visibleRectOf(el);
    if (!r) continue;
    interactive.push(el);
    rects.push({ el, r, label: labelOf(el) });
  }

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
  const focusedEl =
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body &&
    document.activeElement !== document.documentElement &&
    isVisible(document.activeElement)
      ? document.activeElement
      : null;
  const isSubmitControl = (el) =>
    (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) &&
    (el.type === 'submit' || el.type === 'image') &&
    !isDisabledControl(el) &&
    isVisible(el);
  const ownerForm =
    focusedEl && 'form' in focusedEl
      ? focusedEl.form
      : focusedEl
        ? focusedEl.closest('form')
        : null;
  const fallbackScope = !ownerForm && focusedEl ? focusedEl.closest('[role="form"]') || document : document;
  const primarySubmit =
    [...(ownerForm ? document : fallbackScope).querySelectorAll('button, input')].find(
      (el) => isSubmitControl(el) && (ownerForm ? el.form === ownerForm : el.form === null),
    ) || null;
  const focusToSubmitPx = focusedEl && primarySubmit
    ? (() => {
        const fr = visibleRectOf(focusedEl);
        const sr = visibleRectOf(primarySubmit);
        if (!fr || !sr) return null;
        const fc = centerOf(fr);
        const sc = centerOf(sr);
        return Math.round(Math.hypot(sc.x - fc.x, sc.y - fc.y));
      })()
    : null;

  // Lane 1: Parkinson's / Tesler's (repeat inputs missing autocomplete, small touch input font)
  const inputsMissingAutocomplete = [];
  const smallFontInputs = [];
  for (const el of document.querySelectorAll('input, textarea, select')) {
    if (!isVisible(el) || isDisabledControl(el)) continue;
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
    .filter((el) => el.querySelector('svg') && !hasVisibleTextOutsideSvg(el))
    .map((el) => ({ label: accessibleNameOf(el).slice(0, 48) || '(NO ARIA LABEL)' }));

  // Lane 4: Gestalt Proximity across wrapper-per-field, label[for], wrapping label, and aria-labelledby
  const getLabelRect = (labelEl, controlEl) => {
    const labelStyle = window.getComputedStyle(labelEl);
    const hasBoxChrome =
      !labelEl.contains(controlEl) &&
      (parseRgba(labelStyle.backgroundColor)[3] > 0.05 ||
        parseFloat(labelStyle.borderTopWidth) > 0 ||
        parseFloat(labelStyle.borderBottomWidth) > 0);
    if (hasBoxChrome) return clipRectToAncestors(labelEl.getBoundingClientRect(), labelEl);
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    const includeRect = (r, ownerEl) => {
      if (!(r.width > 0 && r.height > 0)) return;
      const clipped = clipRectToAncestors(r, ownerEl);
      if (!clipped) return;
      if (clipped.left < left) left = clipped.left;
      if (clipped.top < top) top = clipped.top;
      if (clipped.right > right) right = clipped.right;
      if (clipped.bottom > bottom) bottom = clipped.bottom;
    };
    const walker = document.createTreeWalker(labelEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const range = document.createRange();
    let node = walker.nextNode();
    while (node) {
      if (node !== controlEl && !controlEl.contains(node)) {
        if (node.nodeType === Node.TEXT_NODE && (node.nodeValue || '').trim().length > 0) {
          if (node.parentElement && isVisible(node.parentElement)) {
            const ps = window.getComputedStyle(node.parentElement);
            const textAlpha = parseRgba(ps.webkitTextFillColor || ps.color)[3];
            if (textAlpha > 0 || parseFloat(ps.webkitTextStrokeWidth) > 0) {
              range.selectNodeContents(node);
              for (const r of range.getClientRects()) includeRect(r, node.parentElement);
            }
          }
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          !node.contains(controlEl) &&
          (node.tagName === 'IMG' || node.tagName === 'SVG' || node.tagName === 'svg') &&
          isVisible(node)
        ) {
          includeRect(node.getBoundingClientRect(), node);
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
    const tr = visibleRectOf(controlEl);
    if (!tr || !isVisible(labelEl)) return;
    const lr = getLabelRect(labelEl, controlEl);
    if (!lr) return;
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
  for (const control of document.querySelectorAll('input[aria-labelledby], select[aria-labelledby], textarea[aria-labelledby], [role="textbox"][aria-labelledby], [role="combobox"][aria-labelledby], [role="listbox"][aria-labelledby]')) {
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

Measure real user-perceived response time using Playwright's Node monotonic clock (`performance.now()`) after `click({ trial: true })` completes actionability checks (so animation/stability wait time is excluded and cross-document navigations never subtract timestamps from different documents). Before clicking, expose a single per-page callback via `page.exposeFunction` and inject a CSP-safe watcher (built in Node with `new Function`, zero browser `eval`) driven by `MutationObserver`, `requestAnimationFrame`, and post-event microtasks so feedback rendered on an outgoing page during a pending navigation notifies Node immediately while re-attaching on `framenavigated`, `domcontentloaded`, and `load` for destination-page feedback. Assert that `feedbackPredicate` transitions from `false` before the click to `true` after it (never matching pre-existing text like `"Idle"` or throwing on a hidden earlier node). Async predicates snapshot the pre-dispatch DOM (up to `5000` elements) and throw `UNVERIFIED:` if that snapshot is incomplete or that cap is exceeded; prefer synchronous predicates on larger documents:

```js
async function measureDohertyFeedback(page, triggerLocator, feedbackPredicate, arg) {
  await triggerLocator.click({ trial: true, timeout: 5000 });
  const alreadyTrue = await page.evaluate(feedbackPredicate, arg);
  if (alreadyTrue) {
    throw new Error('feedbackPredicate was already true before action; check for a distinct post-action state');
  }

  const bindingKey = Symbol.for('emil.dohertyBinding');
  if (!page[bindingKey]) {
    page[bindingKey] = (async () => {
      const listeners = new Map();
      const bindingName = `__emilDohertyNotify_${Math.random().toString(36).slice(2)}`;
      await page.exposeFunction(bindingName, (token, event) => {
        const fn = listeners.get(token);
        if (fn) fn(event);
      });
      return { bindingName, listeners };
    })();
  }
  const { bindingName, listeners } = await page[bindingKey];
  const token = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const armFnName = `__emilDohertyArm_${token}`;
  const installWatcher = new Function(
    'payload',
    `const runPred = (document, window, self, globalThis, location, top, parent, frames, getComputedStyle, __arg) => (${String(feedbackPredicate)})(__arg);
     const predSrc = ${JSON.stringify(String(feedbackPredicate))};
     const { arg, token, bindingName, armFnName, armedInitially } = payload;
     const guardKey = '__emilDoherty_' + token;
     if (window[guardKey]) return;
     window[guardKey] = true;
     const nativeGetComputedStyle = window.getComputedStyle.bind(window);
     const MAX_SNAP_ELEMENTS = 5000;
     const FULL_STYLE_SNAP_MAX = 150;
     let armed = Boolean(armedInitially);
     let arming = false;
     let preCheckPending = false;
     let pendingHit = false;
     let done = false;
     let observing = false;
     let rafId = 0;
     let microScheduled = false;
     let obs = null;
     const stopAt = performance.now() + 6000;
     const armEvents = ['pointerdown', 'mousedown', 'keydown', 'click'];
     const postEvents = ['click', 'submit', 'input', 'change'];
     const SNAP_STYLE_PROPS = [
       'display', 'visibility', 'opacity', 'content-visibility', 'position', 'inset',
       'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
       'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
       'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
       'color', 'background', 'background-color', 'border', 'border-color', 'border-width', 'border-style', 'border-radius',
       'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
       'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
       'outline', 'outline-color', 'outline-width', 'outline-style', 'box-shadow', 'text-shadow', 'fill', 'stroke',
       'transform', 'translate', 'rotate', 'scale', 'offset-path', 'filter', 'backdrop-filter',
       'overflow', 'overflow-x', 'overflow-y', 'clip', 'clip-path',
       'pointer-events', 'cursor', 'user-select', 'z-index',
       'font', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration', 'white-space',
       'flex', 'flex-direction', 'justify-content', 'align-items', 'gap', 'grid-template-columns', 'grid-template-rows', 'transition', 'animation'
     ];
     const docStyle = document.documentElement ? document.documentElement.style : null;
     const sampleCs = document.documentElement ? nativeGetComputedStyle(document.documentElement) : null;
     const csProto = sampleCs ? Object.getPrototypeOf(sampleCs) : Object.prototype;
     const sampleNamedOwnKeys = sampleCs ? Object.keys(sampleCs).filter((k) => !/^\\d+$/.test(k)) : [];
     const sampleNamedOwnSet = new Set(sampleNamedOwnKeys);
     const isNamedOwnOnEngine = (prop) =>
       sampleNamedOwnSet.has(prop) ||
       Boolean(sampleCs && Object.prototype.hasOwnProperty.call(sampleCs, prop));
     const NON_CSS_STYLE_KEYS = new Set([
       'cssText', 'length', 'parentRule', 'item',
       'getPropertyValue', 'getPropertyPriority', 'setProperty', 'removeProperty',
       'constructor', 'toString', 'valueOf', 'hasOwnProperty', 'then', 'toJSON',
     ]);
     const toKebab = (prop) => {
       const s = String(prop);
       if (s.startsWith('--')) return s;
       if (s === 'cssFloat') return 'float';
       const k = s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
       if (docStyle && !(k in docStyle) && '-' + k in docStyle) return '-' + k;
       return k;
     };
     const onArmMessage = (e) => {
       if (e && e.data && e.data.__emilDohertyArm === token) {
         armFromTrigger(false);
       }
     };
     const cleanup = () => {
       if (rafId !== 0) {
         cancelAnimationFrame(rafId);
         rafId = 0;
       }
       if (obs) obs.disconnect();
       for (const evt of armEvents) window.removeEventListener(evt, armOnDispatch, true);
       for (const evt of postEvents) window.removeEventListener(evt, scheduleMicroCheck, false);
       window.removeEventListener('message', onArmMessage, true);
       delete window[guardKey];
       delete window[armFnName];
     };
     const notify = (event) => {
       if (typeof window[bindingName] === 'function') window[bindingName](token, event);
     };
     const finish = (event) => {
       if (done) return;
       done = true;
       cleanup();
       notify(event);
     };
     const reportHit = () => {
       if (done) return;
       if (preCheckPending) {
         if (!pendingHit) {
           pendingHit = true;
           notify('candidate_hit');
         }
         return;
       }
       finish('hit');
     };
     const ensureObserving = () => {
       if (!observing && document.documentElement && obs) {
         observing = true;
         obs.observe(document.documentElement, {
           childList: true,
           subtree: true,
           attributes: true,
           characterData: true,
         });
       }
     };
     const scheduleRaf = () => {
       if (done || !armed || rafId !== 0) return;
       rafId = requestAnimationFrame(() => {
         rafId = 0;
         evaluateNow();
       });
     };
     const evaluateNow = () => {
       if (done || !armed) return;
       if (performance.now() > stopAt) {
         done = true;
         cleanup();
         return;
       }
       ensureObserving();
       try {
         const res = runPred(document, window, window.self, window, window.location, window.top, window.parent, window.frames, nativeGetComputedStyle, arg);
         if (res && typeof res.then === 'function') {
           res.then((ok) => { if (ok) reportHit(); }, () => {});
         } else if (res) {
           reportHit();
           return;
         }
       } catch {}
       scheduleRaf();
     };
     function scheduleMicroCheck() {
       if (done || !armed || microScheduled) return;
       microScheduled = true;
       queueMicrotask(() => {
         microScheduled = false;
         evaluateNow();
       });
     }
     function makeFrozenStyleProxy(frozen, indexedKeys, allowMissingCustom, state) {
       const hasFullIndex = Array.isArray(indexedKeys);
       return new Proxy(Object.create(csProto), {
         get(_target, prop) {
           if (prop === 'getPropertyValue') {
             return (name) => {
               const k = toKebab(name);
               if (k in frozen) return frozen[k];
               if ((docStyle && k in docStyle) || (!allowMissingCustom && k.startsWith('--'))) {
                 state.unverified = true;
               }
               return '';
             };
           }
           if (prop === 'getPropertyPriority') return () => '';
           if (prop === 'length') {
             if (!hasFullIndex) {
               state.unverified = true;
               return 0;
             }
             return indexedKeys.length;
           }
           if (prop === 'item') {
             if (!hasFullIndex) {
               state.unverified = true;
               return () => '';
             }
             return (idx) => indexedKeys[idx >>> 0] || '';
           }
           if (prop === Symbol.iterator) {
             if (!hasFullIndex) {
               state.unverified = true;
               return () => [][Symbol.iterator]();
             }
             return () => indexedKeys[Symbol.iterator]();
           }
           if (prop === 'cssText') return '';
           if (prop === 'parentRule') return null;
           if (prop === 'then' || prop === 'toJSON' || typeof prop === 'symbol') return undefined;
           if (typeof prop === 'string') {
             if (/^\\d+$/.test(prop)) {
               if (!hasFullIndex) {
                 state.unverified = true;
                 return undefined;
               }
               return indexedKeys[Number(prop)];
             }
             const k = toKebab(prop);
             if (k in frozen) return frozen[k];
             if ((docStyle && k in docStyle) || (!allowMissingCustom && k.startsWith('--'))) {
               state.unverified = true;
               return '';
             }
           }
           return undefined;
         },
         has(target, prop) {
           if (typeof prop === 'string' && /^\\d+$/.test(prop)) {
             if (!hasFullIndex) {
               state.unverified = true;
               return false;
             }
             return Number(prop) < indexedKeys.length;
           }
           if (typeof prop === 'string') {
             const k = toKebab(prop);
             if (k in frozen) return !k.startsWith('--') || prop in target;
             const isCss = !NON_CSS_STYLE_KEYS.has(prop) && Boolean((docStyle && (k in docStyle || prop in docStyle)) || k.startsWith('--'));
             if (isCss && (!allowMissingCustom || !k.startsWith('--'))) {
               state.unverified = true;
               return true;
             }
           }
           return prop in target;
         },
         ownKeys() {
           if (!hasFullIndex) {
             state.unverified = true;
             return [];
           }
           return [...indexedKeys.map((_, idx) => String(idx)), ...sampleNamedOwnKeys];
         },
         getOwnPropertyDescriptor(_target, prop) {
           if (typeof prop === 'string') {
             if (/^\\d+$/.test(prop)) {
               if (!hasFullIndex) {
                 state.unverified = true;
                 return undefined;
               }
               if (Number(prop) < indexedKeys.length) {
                 return { value: indexedKeys[Number(prop)], writable: false, enumerable: true, configurable: true };
               }
               return undefined;
             }
             const k = toKebab(prop);
             const isCss = !NON_CSS_STYLE_KEYS.has(prop) && Boolean((docStyle && (k in docStyle || prop in docStyle)) || k.startsWith('--'));
             if (isCss && !(k in frozen) && (!allowMissingCustom || !k.startsWith('--'))) {
               state.unverified = true;
               return undefined;
             }
             if (!isNamedOwnOnEngine(prop)) return undefined;
             if (k in frozen) {
               return { value: frozen[k], writable: true, enumerable: sampleNamedOwnSet.has(prop), configurable: true };
             }
           }
           return undefined;
         },
       });
     }
     function buildPreSnapshot() {
       if (!document.documentElement) return { skipped: true };
       const rawSnapDoc = document.implementation.createHTMLDocument(document.title);
       if (document.doctype) {
         const clonedDt = rawSnapDoc.implementation.createDocumentType(
           document.doctype.name,
           document.doctype.publicId,
           document.doctype.systemId,
         );
         if (rawSnapDoc.doctype) rawSnapDoc.replaceChild(clonedDt, rawSnapDoc.doctype);
         else rawSnapDoc.insertBefore(clonedDt, rawSnapDoc.documentElement);
       } else if (rawSnapDoc.doctype) {
         rawSnapDoc.doctype.remove();
       }
       const clonedRoot = rawSnapDoc.importNode(document.documentElement, true);
       rawSnapDoc.replaceChild(clonedRoot, rawSnapDoc.documentElement);
       const liveEls = [];
       const cloneEls = [];
       const shadowRootPairs = [];
       let shadowCloneFailed = false;
       const collectTree = (liveRoot, cloneRoot) => {
         const lNodes = liveRoot === document.documentElement
           ? [liveRoot, ...liveRoot.querySelectorAll('*')]
           : [...liveRoot.querySelectorAll('*')];
         const cNodes = cloneRoot === clonedRoot
           ? [cloneRoot, ...cloneRoot.querySelectorAll('*')]
           : [...cloneRoot.querySelectorAll('*')];
         if (lNodes.length !== cNodes.length || liveEls.length + lNodes.length > MAX_SNAP_ELEMENTS) {
           shadowCloneFailed = true;
           return;
         }
         for (let i = 0; i < lNodes.length; i += 1) {
           const le = lNodes[i];
           const ce = cNodes[i];
           liveEls.push(le);
           cloneEls.push(ce);
           if (le.shadowRoot) {
             try {
               const csr = ce.shadowRoot || ce.attachShadow({
                 mode: 'open',
                 delegatesFocus: Boolean(le.shadowRoot.delegatesFocus),
                 slotAssignment: le.shadowRoot.slotAssignment || 'named',
               });
               if (!ce.shadowRoot) {
                 shadowCloneFailed = true;
                 return;
               }
               while (csr.firstChild) csr.removeChild(csr.firstChild);
               for (let ci = 0; ci < le.shadowRoot.childNodes.length; ci += 1) {
                 csr.appendChild(rawSnapDoc.importNode(le.shadowRoot.childNodes[ci], true));
               }
               shadowRootPairs.push([le.shadowRoot, csr]);
               collectTree(le.shadowRoot, csr);
               if (shadowCloneFailed) return;
             } catch {
               shadowCloneFailed = true;
               return;
             }
           }
         }
       };
       collectTree(document.documentElement, clonedRoot);
       if (shadowCloneFailed || liveEls.length !== cloneEls.length || liveEls.length > MAX_SNAP_ELEMENTS) {
         return { skipped: true };
       }
       const copyAll = liveEls.length <= FULL_STYLE_SNAP_MAX;
       let argText = '';
       try {
         argText = JSON.stringify(arg === undefined ? '' : arg) || '';
       } catch {}
       const sourceText = predSrc + '\\n' + argText;
       const propSet = new Set(SNAP_STYLE_PROPS);
       const customMatches = sourceText.match(/--[A-Za-z0-9_-]+/g);
       if (customMatches) {
         for (let i = 0; i < customMatches.length; i += 1) propSet.add(customMatches[i]);
       }
       const identMatches = sourceText.match(/[A-Za-z][A-Za-z0-9_-]*/g);
       if (identMatches && docStyle) {
         for (let i = 0; i < identMatches.length; i += 1) {
           const raw = identMatches[i];
           if (raw.length < 3 || raw.length > 64) continue;
           if (raw === 'then' || raw === 'length' || raw === 'constructor' || raw === 'parentRule') continue;
           const k = toKebab(raw);
           if (k in docStyle) propSet.add(k);
         }
       }
       const propsToCopy = Array.from(propSet);
       const captureBefore = /:{1,2}before\\b/i.test(sourceText);
       const captureAfter = /:{1,2}after\\b/i.test(sourceText);
       const liveToClone = new WeakMap();
       for (let i = 0; i < liveEls.length; i += 1) {
         liveToClone.set(liveEls[i], cloneEls[i]);
       }
       const loc = window.location;
       const snapHref = String(loc.href);
       const snapOrigin = String(loc.origin);
       const snapProtocol = String(loc.protocol);
       const snapHost = String(loc.host);
       const snapHostname = String(loc.hostname);
       const snapPort = String(loc.port);
       const snapPathname = String(loc.pathname);
       const snapSearch = String(loc.search);
       const snapHash = String(loc.hash);
       const snapAncestorOrigins = loc.ancestorOrigins ? Array.from(loc.ancestorOrigins) : [];
       const snapLocation = Object.freeze({
         href: snapHref,
         origin: snapOrigin,
         protocol: snapProtocol,
         host: snapHost,
         hostname: snapHostname,
         port: snapPort,
         pathname: snapPathname,
         search: snapSearch,
         hash: snapHash,
         ancestorOrigins: snapAncestorOrigins,
         toString: () => snapHref,
         valueOf: () => snapLocation,
       });
       const snapDocUrl = document.URL;
       const snapDocUri = document.documentURI;
       const snapBaseUri = document.baseURI;
       const snapReferrer = document.referrer;
       const snapDomain = document.domain;
       const snapCookie = (() => {
         try {
           return document.cookie;
         } catch {
           return '';
         }
       })();
       const snapReadyState = document.readyState;
       const snapCharSet = document.characterSet;
       const snapContentType = document.contentType;
       const snapCompatMode = document.compatMode;
       const snapVisState = document.visibilityState;
       const snapHidden = document.hidden;
       const snapHasFocus = typeof document.hasFocus === 'function' ? document.hasFocus() : false;
       const snapScrollX = window.scrollX;
       const snapScrollY = window.scrollY;
       const snapInnerWidth = window.innerWidth;
       const snapInnerHeight = window.innerHeight;
       const snapOuterWidth = window.outerWidth;
       const snapOuterHeight = window.outerHeight;
       const snapDpr = window.devicePixelRatio;
       const snapState = { unverified: false };
       const styleMap = new WeakMap();
       const beforeStyleMap = captureBefore ? new WeakMap() : null;
       const afterStyleMap = captureAfter ? new WeakMap() : null;
       let snapDoc;
       let snapWin;
       const snapGetComputedStyle = (el, pseudo) => {
         if (!el) return makeFrozenStyleProxy(Object.create(null), null, false, snapState);
         if (pseudo) {
           const norm = String(pseudo).trim().toLowerCase();
           if ((norm === ':before' || norm === '::before') && beforeStyleMap && beforeStyleMap.has(el)) {
             const entry = beforeStyleMap.get(el);
             return makeFrozenStyleProxy(entry.frozen, entry.indexedKeys, copyAll, snapState);
           }
           if ((norm === ':after' || norm === '::after') && afterStyleMap && afterStyleMap.has(el)) {
             const entry = afterStyleMap.get(el);
             return makeFrozenStyleProxy(entry.frozen, entry.indexedKeys, copyAll, snapState);
           }
           snapState.unverified = true;
           return makeFrozenStyleProxy(Object.create(null), null, false, snapState);
         }
         const entry = styleMap.get(el);
         if (!entry) {
           snapState.unverified = true;
           return makeFrozenStyleProxy(Object.create(null), null, false, snapState);
         }
         return makeFrozenStyleProxy(entry.frozen, entry.indexedKeys, copyAll, snapState);
       };
       const wrappedCache = new WeakMap();
       const unwrappedCache = new WeakMap();
       const unwrapSnapValue = (v) => {
         if (v === snapDoc) return rawSnapDoc;
         if (v && typeof v === 'object' && unwrappedCache.has(v)) return unwrappedCache.get(v);
         return v;
       };
       const wrapSnapValue = (v) => {
         if (v === rawSnapDoc) return snapDoc;
         if (!v || typeof v !== 'object' || 'nodeType' in v) return v;
         if (wrappedCache.has(v)) return wrappedCache.get(v);
         const p = new Proxy(v, {
           get(t, k) {
             const val = Reflect.get(t, k, t);
             if (typeof val === 'function') {
               return (...args) => wrapSnapValue(val.apply(t, args.map(unwrapSnapValue)));
             }
             return wrapSnapValue(val);
           },
           set(t, k, val) {
             return Reflect.set(t, k, unwrapSnapValue(val), t);
           },
         });
         wrappedCache.set(v, p);
         unwrappedCache.set(p, v);
         return p;
       };
       snapDoc = new Proxy(rawSnapDoc, {
         get(target, prop) {
           if (prop === 'location') return snapLocation;
           if (prop === 'defaultView') return snapWin;
           if (prop === 'elementFromPoint') {
             return () => {
               snapState.unverified = true;
               return null;
             };
           }
           if (prop === 'elementsFromPoint') {
             return () => {
               snapState.unverified = true;
               return [];
             };
           }
           const val = Reflect.get(target, prop, target);
           return typeof val === 'function'
             ? (...args) => wrapSnapValue(val.apply(target, args.map(unwrapSnapValue)))
             : wrapSnapValue(val);
         },
       });
       const SnapRange = function Range() {
         return snapDoc.createRange();
       };
       if (typeof window.Range === 'function') {
         SnapRange.prototype = window.Range.prototype;
         Object.setPrototypeOf(SnapRange, window.Range);
       }
       const snapTop = window.top === window ? null : window.top;
       const snapParent = window.parent === window ? null : window.parent;
       snapWin = new Proxy(window, {
         get(target, prop) {
           if (prop === 'document') return snapDoc;
           if (prop === 'window' || prop === 'self' || prop === 'frames' || prop === 'globalThis') return snapWin;
           if (prop === 'top') return snapTop === null ? snapWin : snapTop;
           if (prop === 'parent') return snapParent === null ? snapWin : snapParent;
           if (prop === 'location') return snapLocation;
           if (prop === 'getComputedStyle') return snapGetComputedStyle;
           if (prop === 'Range') return SnapRange;
           if (prop === 'scrollX' || prop === 'pageXOffset') return snapScrollX;
           if (prop === 'scrollY' || prop === 'pageYOffset') return snapScrollY;
           if (prop === 'innerWidth') return snapInnerWidth;
           if (prop === 'innerHeight') return snapInnerHeight;
           if (prop === 'outerWidth') return snapOuterWidth;
           if (prop === 'outerHeight') return snapOuterHeight;
           if (prop === 'devicePixelRatio') return snapDpr;
           const val = Reflect.get(target, prop, target);
           return typeof val === 'function' ? val.bind(target) : val;
         },
       });
       const capturePseudo = (le, ce, pseudoName, map) => {
         const pcs = nativeGetComputedStyle(le, pseudoName);
         const pf = Object.create(null);
         const pKeys = copyAll ? [] : null;
         if (copyAll) {
           for (let j = 0; j < pcs.length; j += 1) {
             const p = pcs[j];
             pKeys.push(p);
             pf[p] = pcs.getPropertyValue(p);
           }
           for (let j = 0; j < sampleNamedOwnKeys.length; j += 1) {
             const rawK = sampleNamedOwnKeys[j];
             const pk = toKebab(rawK);
             if (docStyle && (pk in docStyle || rawK in docStyle) && !(pk in pf)) {
               pf[pk] = pcs.getPropertyValue(pk);
             }
           }
         }
         for (let j = 0; j < propsToCopy.length; j += 1) {
           const p = propsToCopy[j];
           if (!(p in pf)) pf[p] = pcs.getPropertyValue(p);
         }
         if (!('content' in pf)) pf.content = pcs.getPropertyValue('content');
         map.set(ce, { frozen: pf, indexedKeys: pKeys });
       };
       let snapActiveEl = null;
       for (let i = 0; i < liveEls.length; i += 1) {
         const le = liveEls[i];
         const ce = cloneEls[i];
         if (le === document.activeElement) snapActiveEl = ce;
         const cs = nativeGetComputedStyle(le);
         const frozen = Object.create(null);
         const indexedKeys = copyAll ? [] : null;
         if (copyAll) {
           for (let j = 0; j < cs.length; j += 1) {
             const p = cs[j];
             indexedKeys.push(p);
             frozen[p] = cs.getPropertyValue(p);
           }
           for (let j = 0; j < sampleNamedOwnKeys.length; j += 1) {
             const rawK = sampleNamedOwnKeys[j];
             const pk = toKebab(rawK);
             if (docStyle && (pk in docStyle || rawK in docStyle) && !(pk in frozen)) {
               frozen[pk] = cs.getPropertyValue(pk);
             }
           }
         }
         for (let j = 0; j < propsToCopy.length; j += 1) {
           const p = propsToCopy[j];
           if (!(p in frozen)) frozen[p] = cs.getPropertyValue(p);
         }
         if (!copyAll && le.style) {
           for (let j = 0; j < le.style.length; j += 1) {
             const p = le.style[j];
             if (!(p in frozen)) frozen[p] = cs.getPropertyValue(p);
           }
         }
         styleMap.set(ce, { frozen, indexedKeys });
         if (beforeStyleMap) capturePseudo(le, ce, '::before', beforeStyleMap);
         if (afterStyleMap) capturePseudo(le, ce, '::after', afterStyleMap);
         const rect = le.getBoundingClientRect();
         const rects = Array.from(le.getClientRects());
         Object.defineProperty(rects, 'item', { value: (idx) => rects[idx] || null });
         ce.getBoundingClientRect = () => rect;
         ce.getClientRects = () => rects;
         try {
           if (le instanceof HTMLAnchorElement || le instanceof HTMLAreaElement) {
             const aProps = ['href', 'origin', 'protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash'];
             for (let ai = 0; ai < aProps.length; ai += 1) {
               const ap = aProps[ai];
               const av = le[ap];
               Object.defineProperty(ce, ap, { configurable: true, get: () => av });
             }
           }
           if (le instanceof HTMLFormElement) {
             const act = le.action;
             Object.defineProperty(ce, 'action', { configurable: true, get: () => act });
           }
           if ('src' in le && typeof le.src === 'string') {
             const sVal = le.src;
             Object.defineProperty(ce, 'src', { configurable: true, get: () => sVal });
           }
           if ('currentSrc' in le && typeof le.currentSrc === 'string') {
             const csVal = le.currentSrc;
             Object.defineProperty(ce, 'currentSrc', { configurable: true, get: () => csVal });
           }
         } catch {}
         try {
           if (typeof le.checkVisibility === 'function') {
             const cvBase = le.checkVisibility();
             const cvOp = cvBase && le.checkVisibility({ checkOpacity: true });
             const cvVis = cvBase && le.checkVisibility({ checkVisibilityCSS: true });
             const cvAuto = cvBase && le.checkVisibility({ contentVisibilityAuto: true });
             ce.checkVisibility = (opts) => {
               if (!cvBase) return false;
               if (opts && (opts.checkOpacity || opts.opacityProperty) && !cvOp) return false;
               if (opts && (opts.checkVisibilityCSS || opts.visibilityProperty) && !cvVis) return false;
               if (opts && opts.contentVisibilityAuto && !cvAuto) return false;
               return true;
             };
           }
           const cw = le.clientWidth;
           const ch = le.clientHeight;
           const ct = le.clientTop;
           const cl = le.clientLeft;
           const sw = le.scrollWidth;
           const sh = le.scrollHeight;
           const st = le.scrollTop;
           const sl = le.scrollLeft;
           Object.defineProperties(ce, {
             clientWidth: { configurable: true, get: () => cw },
             clientHeight: { configurable: true, get: () => ch },
             clientTop: { configurable: true, get: () => ct },
             clientLeft: { configurable: true, get: () => cl },
             scrollWidth: { configurable: true, get: () => sw },
             scrollHeight: { configurable: true, get: () => sh },
             scrollTop: { configurable: true, get: () => st },
             scrollLeft: { configurable: true, get: () => sl },
           });
           if (le instanceof HTMLElement) {
             const ow = le.offsetWidth;
             const oh = le.offsetHeight;
             const ot = le.offsetTop;
             const ol = le.offsetLeft;
             const it = le.innerText;
             const opNode = le.offsetParent ? liveToClone.get(le.offsetParent) || null : null;
             Object.defineProperties(ce, {
               offsetWidth: { configurable: true, get: () => ow },
               offsetHeight: { configurable: true, get: () => oh },
               offsetTop: { configurable: true, get: () => ot },
               offsetLeft: { configurable: true, get: () => ol },
               offsetParent: { configurable: true, get: () => opNode },
               innerText: { configurable: true, get: () => it },
             });
           }
         } catch {}
         if (le instanceof HTMLInputElement || le instanceof HTMLTextAreaElement || le instanceof HTMLSelectElement) {
           try {
             if (le instanceof HTMLInputElement && le.type === 'file') {
               let snapFiles;
               try {
                 const dt = new DataTransfer();
                 if (le.files) {
                   for (let fi = 0; fi < le.files.length; fi += 1) dt.items.add(le.files[fi]);
                 }
                 snapFiles = dt.files;
               } catch {
                 const arr = le.files ? Array.from(le.files) : [];
                 Object.defineProperty(arr, 'item', { value: (idx) => arr[idx >>> 0] || null });
                 snapFiles = arr;
               }
               const fVal = le.value;
               Object.defineProperty(ce, 'value', { configurable: true, get: () => fVal });
               Object.defineProperty(ce, 'files', { configurable: true, get: () => snapFiles });
             } else {
               const val = le.value;
               try { ce.value = val; } catch {}
               Object.defineProperty(ce, 'value', { configurable: true, get: () => val });
               if ('checked' in le) {
                 const chk = le.checked;
                 try { ce.checked = chk; } catch {}
                 Object.defineProperty(ce, 'checked', { configurable: true, get: () => chk });
               }
               if (le instanceof HTMLInputElement) {
                 const ind = le.indeterminate;
                 try { ce.indeterminate = ind; } catch {}
                 Object.defineProperty(ce, 'indeterminate', { configurable: true, get: () => ind });
               }
               if ('selectedIndex' in le) {
                 const idx = le.selectedIndex;
                 try { ce.selectedIndex = idx; } catch {}
                 Object.defineProperty(ce, 'selectedIndex', { configurable: true, get: () => idx });
               }
               if (le instanceof HTMLSelectElement) {
                 for (let oi = 0; oi < le.options.length && oi < ce.options.length; oi += 1) {
                   ce.options[oi].selected = le.options[oi].selected;
                 }
               }
             }
           } catch {}
         }
       }
       try {
         Object.defineProperties(rawSnapDoc, {
           URL: { configurable: true, get: () => snapDocUrl },
           documentURI: { configurable: true, get: () => snapDocUri },
           baseURI: { configurable: true, get: () => snapBaseUri },
           referrer: { configurable: true, get: () => snapReferrer },
           domain: { configurable: true, get: () => snapDomain },
           cookie: { configurable: true, get: () => snapCookie },
           readyState: { configurable: true, get: () => snapReadyState },
           characterSet: { configurable: true, get: () => snapCharSet },
           contentType: { configurable: true, get: () => snapContentType },
           compatMode: { configurable: true, get: () => snapCompatMode },
           defaultView: { configurable: true, get: () => snapWin },
           activeElement: { configurable: true, get: () => snapActiveEl || rawSnapDoc.body },
           visibilityState: { configurable: true, get: () => snapVisState },
           hidden: { configurable: true, get: () => snapHidden },
           hasFocus: { configurable: true, value: () => snapHasFocus },
         });
         rawSnapDoc.getRootNode = () => snapDoc;
       } catch {}
       const bindTreeNodes = (rootNode) => {
         const allWalker = rawSnapDoc.createTreeWalker(rootNode, NodeFilter.SHOW_ALL);
         let wn = allWalker.nextNode();
         while (wn) {
           try {
             Object.defineProperty(wn, 'ownerDocument', { configurable: true, get: () => snapDoc });
             Object.defineProperty(wn, 'baseURI', { configurable: true, get: () => snapBaseUri });
             if (typeof wn.getRootNode === 'function') {
               const origGetRoot = wn.getRootNode.bind(wn);
               wn.getRootNode = (opts) => {
                 const r = origGetRoot(opts);
                 return r === rawSnapDoc ? snapDoc : r;
               };
             }
             if (wn.parentNode === rawSnapDoc) {
               Object.defineProperty(wn, 'parentNode', { configurable: true, get: () => snapDoc });
             }
           } catch {}
           wn = allWalker.nextNode();
         }
       };
       bindTreeNodes(rawSnapDoc);
       for (let si = 0; si < shadowRootPairs.length; si += 1) {
         const [lsr, csr] = shadowRootPairs[si];
         const sActive = lsr.activeElement ? liveToClone.get(lsr.activeElement) || null : null;
         try {
           Object.defineProperty(csr, 'activeElement', { configurable: true, get: () => sActive });
           Object.defineProperty(csr, 'ownerDocument', { configurable: true, get: () => snapDoc });
           Object.defineProperty(csr, 'baseURI', { configurable: true, get: () => snapBaseUri });
           csr.elementFromPoint = () => {
             snapState.unverified = true;
             return null;
           };
           csr.elementsFromPoint = () => {
             snapState.unverified = true;
             return [];
           };
           if (typeof csr.getRootNode === 'function') {
             const origSrRoot = csr.getRootNode.bind(csr);
             csr.getRootNode = (opts) => {
               const r = origSrRoot(opts);
               return r === rawSnapDoc ? snapDoc : r;
             };
           }
         } catch {}
         bindTreeNodes(csr);
       }
       return {
         skipped: false,
         state: snapState,
         snapDoc,
         snapWin,
         snapLocation,
         snapTop: snapTop === null ? snapWin : snapTop,
         snapParent: snapParent === null ? snapWin : snapParent,
         snapGetComputedStyle,
       };
     }
     function armFromTrigger(skipPreCheck) {
       if (done || armed || arming) return;
       arming = true;
       for (const evt of armEvents) window.removeEventListener(evt, armOnDispatch, true);
       window.removeEventListener('message', onArmMessage, true);
       if (!skipPreCheck) {
         try {
           const pre = runPred(document, window, window.self, window, window.location, window.top, window.parent, window.frames, nativeGetComputedStyle, arg);
           if (pre && typeof pre.then === 'function') {
             pre.catch(() => {});
             let snap = null;
             try {
               snap = buildPreSnapshot();
             } catch {
               snap = { skipped: true };
             }
             notify('start');
             if (!snap || snap.skipped) {
               finish('unverified_precheck');
               return;
             }
             preCheckPending = true;
             Promise.resolve()
               .then(() => runPred(snap.snapDoc, snap.snapWin, snap.snapWin, snap.snapWin, snap.snapLocation, snap.snapTop, snap.snapParent, snap.snapWin, snap.snapGetComputedStyle, arg))
               .then(
                 (wasTrueOnPreDoc) => {
                   preCheckPending = false;
                   if (done) return;
                   if (snap.state.unverified) {
                     finish('unverified_precheck');
                     return;
                   }
                   if (wasTrueOnPreDoc) {
                     finish('already_true');
                     return;
                   }
                   if (pendingHit) {
                     finish('hit');
                     return;
                   }
                   evaluateNow();
                 },
                 () => {
                   preCheckPending = false;
                   if (done) return;
                   finish('unverified_precheck');
                 },
               );
             armed = true;
             ensureObserving();
             scheduleRaf();
             return;
           }
           notify('start');
           if (pre) {
             finish('already_true');
             return;
           }
         } catch {
           preCheckPending = false;
           notify('start');
         }
       } else {
         notify('start');
       }
       armed = true;
       ensureObserving();
       scheduleRaf();
     }
     function armOnDispatch(e) {
       if (e && e.isTrusted === false) return;
       armFromTrigger(false);
     }
     window[armFnName] = armFromTrigger;
     obs = new MutationObserver(scheduleMicroCheck);
     for (const evt of postEvents) window.addEventListener(evt, scheduleMicroCheck, false);
     if (armed) {
       ensureObserving();
       evaluateNow();
     } else {
       window.addEventListener('message', onArmMessage, true);
       for (const evt of armEvents) window.addEventListener(evt, armOnDispatch, true);
     }`,
  );

  const installChildFrameArmer = ({ token: tk, bindingName: bName, armFnName: aFn }) => {
    const guardKey = `__emilDohertyChild_${tk}`;
    if (window[guardKey]) return;
    window[guardKey] = true;
    const armEvents = ['pointerdown', 'mousedown', 'keydown', 'click'];
    let timer = 0;
    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }
      for (const evt of armEvents) window.removeEventListener(evt, onDispatch, true);
      delete window[guardKey];
    };
    const onDispatch = (e) => {
      if (e && e.isTrusted === false) return;
      cleanup();
      try {
        if (window.top && typeof window.top[aFn] === 'function') {
          window.top[aFn](false);
          return;
        }
      } catch {}
      try {
        if (window.top) {
          window.top.postMessage({ __emilDohertyArm: tk }, '*');
          if (typeof window[bName] === 'function') window[bName](tk, 'start');
          return;
        }
      } catch {}
      if (typeof window[bName] === 'function') window[bName](tk, 'frame_start');
    };
    timer = setTimeout(cleanup, 6000);
    for (const evt of armEvents) window.addEventListener(evt, onDispatch, true);
  };

  let tStart = null;
  let tCandidate = null;
  let timer = null;
  let settled = false;
  let resolveHit;
  let rejectHit;
  const hitPromise = new Promise((resolve, reject) => {
    resolveHit = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    rejectHit = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
  });
  hitPromise.catch(() => {});

  const armDeadline = (msBudget) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      rejectHit(new Error('Timed out waiting for feedbackPredicate within 5000ms'));
    }, msBudget);
  };

  listeners.set(token, (event) => {
    const now = performance.now();
    if (event === 'start') {
      if (tStart === null) {
        tStart = now;
        armDeadline(5000);
      }
      return;
    }
    if (event === 'frame_start') {
      if (tStart === null) {
        tStart = now;
        armDeadline(5000);
      }
      page.evaluate((fn) => {
        if (typeof window[fn] === 'function') window[fn](true);
      }, armFnName).catch(() => {});
      return;
    }
    if (event === 'already_true') {
      rejectHit(new Error('feedbackPredicate became true before click dispatch'));
      return;
    }
    if (event === 'unverified_precheck') {
      rejectHit(
        new Error(
          'UNVERIFIED: pre-dispatch async DOM snapshot incomplete or exceeded 5000 elements; use a synchronous feedbackPredicate',
        ),
      );
      return;
    }
    if (event === 'candidate_hit') {
      if (tCandidate === null) tCandidate = now;
      return;
    }
    if (event === 'hit') {
      resolveHit(tCandidate !== null ? tCandidate : now);
    }
  });

  const attachChildArmers = async () => {
    for (const frame of page.frames()) {
      if (frame !== page.mainFrame()) {
        await frame.evaluate(installChildFrameArmer, { token, bindingName, armFnName }).catch(() => {});
      }
    }
  };
  const attachToNavigatedFrame = (frame) => {
    if (settled) return;
    if (!frame || frame === page.mainFrame()) {
      if (tStart !== null) {
        page.evaluate(installWatcher, { arg, token, bindingName, armFnName, armedInitially: true }).catch(() => {});
      }
    } else if (tStart === null) {
      frame.evaluate(installChildFrameArmer, { token, bindingName, armFnName }).catch(() => {});
    }
  };
  const onMainLifecycle = () => attachToNavigatedFrame(page.mainFrame());
  page.on('framenavigated', attachToNavigatedFrame);
  page.on('domcontentloaded', onMainLifecycle);
  page.on('load', onMainLifecycle);

  armDeadline(5000);

  try {
    await page.evaluate(installWatcher, { arg, token, bindingName, armFnName, armedInitially: false });
    await attachChildArmers();
    const tFallback = performance.now();
    const clickPromise = triggerLocator.click({ noWaitAfter: true, timeout: 5000 });
    clickPromise.catch((err) => rejectHit(err));
    const [, tHit] = await Promise.all([clickPromise, hitPromise]);
    const origin = tStart !== null ? tStart : tFallback;
    const ms = Math.round(Math.max(0, tHit - origin));
    return { ms, pass: ms <= 400 };
  } finally {
    if (timer) clearTimeout(timer);
    listeners.delete(token);
    page.off('framenavigated', attachToNavigatedFrame);
    page.off('domcontentloaded', onMainLifecycle);
    page.off('load', onMainLifecycle);
  }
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
