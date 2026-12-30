# Architectural Critique Rubric

Evaluate through whichever lenses apply to the subsystem under review:

- **Abstraction Fit** — Does each abstraction pull its weight, separate things that change independently, and keep domain logic untangled from wiring?
- **Data Model** — Do stored/runtime shapes match actual access patterns, and are types honest rather than hiding ambiguity behind optional bags?
- **Boundary Discipline** — Is validation concentrated at entry points, are errors propagated cleanly, and can core logic be tested in isolation?
- **Evolution Readiness** — Is the design integrated rather than bolted on, without hardcoded assumptions or dead legacy paths?
- **Complexity vs. Value** — Is complexity spent on genuine invariants rather than accidental boilerplate or indirection?
- **Consistency** — Does it follow repository conventions, or diverge without a clear reason?
