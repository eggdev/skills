---
description: "Block line-level lint and type-checker suppressions without an external https:// issue or spec URL."
condition: "(?m)^(?![^\\n]*https://)[^\\n]*(?:(?://|/\\*)\\s*eslint-disable-(?:next-line|line)\\b|#\\s*type:\\s*ignore\\b|#\\s*noqa\\b|#\\s*rubocop:disable\\b|//\\s*nolint\\b|#!?\\[allow\\()"
scope: "tool:edit(*.ts), tool:write(*.ts), tool:edit(*.tsx), tool:write(*.tsx), tool:edit(*.js), tool:write(*.js), tool:edit(*.jsx), tool:write(*.jsx), tool:edit(*.mjs), tool:write(*.mjs), tool:edit(*.cjs), tool:write(*.cjs), tool:edit(*.py), tool:write(*.py), tool:edit(*.rb), tool:write(*.rb), tool:edit(*.go), tool:write(*.go), tool:edit(*.rs), tool:write(*.rs)"
tier: block
interruptMode: always
---

Do not add line-level lint or type-checker suppressions (`eslint-disable-next-line`,
`eslint-disable-line`, `# type: ignore`, `# noqa`, `# rubocop:disable`, `// nolint`,
`#[allow(...)]`) without an external `https://...` issue or specification URL on
the same line.

1. Fix the underlying lint or type error directly in the code.
2. If the tool is provably wrong, cite the external `https://...` issue or spec URL
   on the suppression line.
