---
name: emil-ask-emil
description: "Route UI and design-engineering tasks to the right core `emil-*` skill or progressive-disclosure reference guide in `references/*.md`."
---

# Ask Emil (UI & Design Engineering Router)

Pick **one or two** guides for the exact phase of work, never five at once.
Core workflow skills are installed globally; specialized material/motion/system guides live right inside this skill under `references/` for on-demand progressive disclosure.

## 1. Route by Phase

| Phase | Situation | Primary Global Skills & Disclosed References |
| --- | --- | --- |
| **Decide** | Undecided idea or UI direction | `/emil-product-thinking` (grill the idea), `/emil-prototype` (3-5 live variants), `/emil-laws-of-ux` (flow/choice evaluation), [references/emil-get-creative.md](references/emil-get-creative.md), [references/emil-pick-ui-library.md](references/emil-pick-ui-library.md) |
| **Foundation** | Screen structure, hierarchy, type, palette | `/emil-design-foundations`, [references/emil-typography.md](references/emil-typography.md), [references/emil-color.md](references/emil-color.md), [references/emil-surfaces.md](references/emil-surfaces.md) |
| **Build** | Components, forms, motion, gestures, pages | `/emil-component-design`, `/emil-forms-and-inputs`, [references/emil-animate.md](references/emil-animate.md), [references/emil-choreograph.md](references/emil-choreograph.md), [references/emil-gestures.md](references/emil-gestures.md), [references/emil-animate-expo.md](references/emil-animate-expo.md), [references/emil-marketing-pages.md](references/emil-marketing-pages.md) |
| **Refine** | Static polish, feel, mobile, CLS, speed | `/emil-ui-polish`, `/emil-touch-and-accessibility`, `/emil-fix-layout-shift`, [references/emil-interaction-details.md](references/emil-interaction-details.md), [references/emil-mobile-native.md](references/emil-mobile-native.md), [references/emil-performance.md](references/emil-performance.md), [references/emil-interrupt-ui.md](references/emil-interrupt-ui.md) |
| **Check & Ship** | Diff critique, live adversarial UX, launch sweep | `/emil-ui-review`, `/emil-laws-of-ux`, `/emil-prep-for-prod`, `/emil-unslop-code`, `/emil-unslop-writing`, [references/emil-unslop-design.md](references/emil-unslop-design.md), [references/emil-break-ui.md](references/emil-break-ui.md), [references/emil-review-animations.md](references/emil-review-animations.md) |
| **Design Systems** | `DESIGN.md`, tokens, drift audit, taste | [references/emil-design-system-setup.md](references/emil-design-system-setup.md), [references/emil-design-system-docs.md](references/emil-design-system-docs.md), [references/emil-design-system-review.md](references/emil-design-system-review.md), [references/emil-kitchen-sink.md](references/emil-kitchen-sink.md), [references/emil-learn-taste.md](references/emil-learn-taste.md) |

## 2. Disclosed Reference Index (`references/*.md`)

Load only the file matching the problem in front of you:

- **Motion & Gestures:**
  - [references/emil-animate.md](references/emil-animate.md) (and [references/emil-animations.md](references/emil-animations.md)) - whether to animate, curves, `100-300ms` timing, springs, CSS/WAAPI/Framer Motion/SVG techniques
  - [references/emil-choreograph.md](references/emil-choreograph.md) - staggers, multi-element entrances, view swaps
  - [references/emil-gestures.md](references/emil-gestures.md) - 1:1 drag/swipe/sheet tracking & spring release
  - [references/emil-animate-expo.md](references/emil-animate-expo.md) - React Native / Expo Reanimated & Gesture Handler
  - [references/emil-apple-design.md](references/emil-apple-design.md) - fluid springs, rubber-banding, interruptible materials
  - [references/emil-interrupt-ui.md](references/emil-interrupt-ui.md) - rapid-click / mid-flight interruption testing
  - [references/emil-find-animation-opportunities.md](references/emil-find-animation-opportunities.md), [references/emil-improve-animations.md](references/emil-improve-animations.md), [references/emil-remove-animations.md](references/emil-remove-animations.md), [references/emil-review-animations.md](references/emil-review-animations.md)
  - [references/emil-ask-lapse.md](references/emil-ask-lapse.md) - Lapse slow-mo animation inspector
  - [references/emil-ask-sonner.md](references/emil-ask-sonner.md) - Sonner toast API & patterns
- **Visual Craft & Platform:**
  - [references/emil-color.md](references/emil-color.md) - OKLCH tonal scales, dark mode derivation, APCA/WCAG contrast, P3/Tailwind tokens
  - [references/emil-typography.md](references/emil-typography.md) - variable fonts, type scales, optical tracking, wrapping, truncation
  - [references/emil-surfaces.md](references/emil-surfaces.md) - alpha borders, layered shadows, concentric radii, dark-mode elevation
  - [references/emil-interaction-details.md](references/emil-interaction-details.md) - tooltip skip delays, hover intent, submenu safe triangles, velocity thresholds
  - [references/emil-mobile-native.md](references/emil-mobile-native.md) - sticky hover, `100dvh`, iOS 16px input zoom, safe areas, virtual keyboard, overscroll
  - [references/emil-performance.md](references/emil-performance.md) - virtualization, GPU compositing, preloading, frame-drop elimination
  - [references/emil-marketing-pages.md](references/emil-marketing-pages.md) - landing pages, docs, changelogs, motion restraint, SSG/SEO
  - [references/emil-unslop-design.md](references/emil-unslop-design.md) - stripping AI UI watermarks (indigo gradients, glassmorphism, centered-hero sameness)
  - [references/emil-break-ui.md](references/emil-break-ui.md) - worst-case data stress toggle (long strings, empty states, 1,000 rows)
  - [references/emil-design-eng.md](references/emil-design-eng.md) - broad design-engineering fallback overview
- **Vocabulary, Tooling & Packaging:**
  - [references/emil-design-vocabulary.md](references/emil-design-vocabulary.md), [references/emil-engineering-vocabulary.md](references/emil-engineering-vocabulary.md), [references/emil-animation-vocabulary.md](references/emil-animation-vocabulary.md)
  - [references/emil-build-a-tool.md](references/emil-build-a-tool.md), [references/emil-borrow-a-brain.md](references/emil-borrow-a-brain.md), [references/emil-package-my-work.md](references/emil-package-my-work.md)

## 3. Common Overlap Disambiguations

- **Layout wrong vs unfinished:** structure/hierarchy wrong -> `/emil-design-foundations`; structure right, details rough -> `/emil-ui-polish`.
- **Fix vs judge:** fix defects on a component -> `/emil-ui-polish`; critique a diff -> `/emil-ui-review`; pre-launch whole-app fix sweep -> `/emil-prep-for-prod`.
- **Static review vs live adversarial user:** diff craft critique -> `/emil-ui-review`; mechanical ship sweep -> `/emil-prep-for-prod`; worst-case field strings -> [references/emil-break-ui.md](references/emil-break-ui.md); live adversarial journey against all 30 psychology laws -> `/emil-laws-of-ux`.
- **Curve vs response feel:** easing/duration/spring -> [references/emil-animate.md](references/emil-animate.md); delay/threshold/hover-intent -> [references/emil-interaction-details.md](references/emil-interaction-details.md).
- **Phone bug vs accessibility lock-out:** keyboard/ARIA/44px hit areas -> `/emil-touch-and-accessibility`; viewport chrome/overscroll/sticky hover -> [references/emil-mobile-native.md](references/emil-mobile-native.md).
- **Slow vs jumpy:** dropped frames/load latency -> [references/emil-performance.md](references/emil-performance.md); content shifting unexpectedly -> `/emil-fix-layout-shift`.
