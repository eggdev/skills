---
description: "Fix line-level lint and type errors instead of suppressing them. Suppression comments require explicit justification."
condition: "(?m)^(?![^\\n]*https://)[^\\n]*(?:eslint-disable-(?:next-line|line)\\b|type:\\s*ignore\\b|#\\s*noqa\\b|rubocop:disable\\b|//\\s*nolint\\b|#\\[allow\\()"
scope: "tool:edit(*.ts), tool:write(*.ts), tool:edit(*.tsx), tool:write(*.tsx), tool:edit(*.js), tool:write(*.js), tool:edit(*.jsx), tool:write(*.jsx), tool:edit(*.mjs), tool:write(*.mjs), tool:edit(*.cjs), tool:write(*.cjs), tool:edit(*.py), tool:write(*.py), tool:edit(*.rb), tool:write(*.rb), tool:edit(*.go), tool:write(*.go), tool:edit(*.rs), tool:write(*.rs)"
tier: nudge
interruptMode: never
---

You added a lint or type-checker suppression. Fix the code instead of silencing
the tool.

1. Resolve the underlying finding directly.
2. If the tool is provably wrong, document the concrete reason or external
   `https://...` issue URL on the suppression line.
