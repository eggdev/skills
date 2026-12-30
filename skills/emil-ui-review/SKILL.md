---
name: emil-ui-review
description: "Review UI diffs, components, or PRs against a design-engineering craft bar across interaction, accessibility, motion, layout stability, and polish."
---

# UI Review

Judge interface code against a strict design-engineering bar and report ranked findings (`Blocked`, `Approve with changes`, or `Ship it`). Read-only review skill; does not review backend business logic.

For exact domain thresholds, consult [STANDARDS.md](STANDARDS.md), sibling core skills (`/emil-design-foundations`, `/emil-ui-polish`, `/emil-forms-and-inputs`, `/emil-touch-and-accessibility`, `/emil-component-design`), and the progressive-disclosure guides under `../emil-ask-emil/references/`.

## Operating Posture

Review like a senior design engineer with zero tolerance for "it renders." AI-generated interfaces often look plausible in a static screenshot and fail under a real cursor, keyboard, thumb, slow network, or dynamic data update. Assume the happy path was tested and the interaction edges were not.

## Priority Review Dimensions

Read the entire diff first, then evaluate in triage order:

1. **Correctness of interaction** - full mouse, keyboard (`Enter`/`Escape`/focus), and touch operability; no hover-only core actions. Delays, thresholds, and hover intent follow [../emil-ask-emil/references/emil-interaction-details.md](../emil-ask-emil/references/emil-interaction-details.md).
2. **Accessibility & mobile floor** - `>= 44x44px` hit areas, accessible labels on icon buttons, visible focus rings, `prefers-reduced-motion`, APCA/WCAG contrast, `>= 16px` touch inputs. See `/emil-touch-and-accessibility`, [../emil-ask-emil/references/emil-color.md](../emil-ask-emil/references/emil-color.md), and [../emil-ask-emil/references/emil-mobile-native.md](../emil-ask-emil/references/emil-mobile-native.md).
3. **Layout stability** - zero CLS from async data/fonts, `tabular-nums` on dynamic figures, constant font-weight across hover/active states. See `/emil-ui-polish` and `/emil-fix-layout-shift`.
4. **Motion** - justified, frequency-appropriate, steep `ease-out` / spring curves, `100-300ms` (`<= 400ms` page transitions), GPU-only `transform`/`opacity`, interruptible mid-flight. See [../emil-ask-emil/references/emil-animate.md](../emil-ask-emil/references/emil-animate.md).
5. **Spacing & hierarchy** - consistent scale, aligned edges, single clear primary action per view, visual restraint. See `/emil-design-foundations` and [../emil-ask-emil/references/emil-unslop-design.md](../emil-ask-emil/references/emil-unslop-design.md).
6. **Typography** - disciplined scale, `<= 65ch` measure, `text-wrap: balance` on headings only, optical display tracking, no fake weights. See [../emil-ask-emil/references/emil-typography.md](../emil-ask-emil/references/emil-typography.md).
7. **Surface & depth** - receding alpha borders, layered shadows, concentric nested radii (`inner = outer - padding`), intentional dark-mode elevation. See [../emil-ask-emil/references/emil-surfaces.md](../emil-ask-emil/references/emil-surfaces.md) and [../emil-ask-emil/references/emil-color.md](../emil-ask-emil/references/emil-color.md).
8. **Component API** - composable children/compound components over boolean prop soup when introducing shared UI. See `/emil-component-design`.
9. **Performance** - lists `> 200` rows virtualized, sized media, zero render storms. See [../emil-ask-emil/references/emil-performance.md](../emil-ask-emil/references/emil-performance.md).
10. **Final polish** - empty/loading/error states, truncation, token-based `z-index`. See `/emil-ui-polish`.

## Flag on Sight (Escalation Triggers)

- `transition: all` or animating `width`/`height`/`margin`/`top`/`left` instead of `transform`/`opacity`.
- `ease-in` on entrances, hovers, or presses (valid only on subtle exits `<= 150ms`).
- Animation on keyboard shortcuts, command-palette toggles, or `100+/day` actions, or missing `prefers-reduced-motion`.
- Hover-only core actions or icon-only buttons without an accessible label.
- `<input>` / `<textarea>` / `<select>` under `16px` on coarse pointers (triggers iOS Safari auto-zoom).
- Dynamic counters/prices without `tabular-nums` or async slots without reserved dimensions.
- Font-weight changes on `:hover` or active tabs causing pixel reflow.
- Arbitrary `z-index: 9999` or unvirtualized lists exceeding `200` rows.

## Output Format

- **Verdict:** **Blocked** (interaction or accessibility floor broken), **Approve with changes**, or **Ship it**.
- **Blocking / Should fix / Nits:** For each finding, state `file:line`, what fails and why, and the concrete numeric/CSS fix citing [STANDARDS.md](STANDARDS.md) or the owning guide above. If nothing fails the bar, return a clean **Ship it** without invented nitpicks.
