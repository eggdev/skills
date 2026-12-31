---
description: "Block unlinked @ts-nocheck, @ts-ignore, biome-ignore, oxlint-disable, and file-wide eslint-disable comments unless paired with an external https:// issue or spec URL."
condition: "(?m)^(?![^\\n]*https://)(?:\\s*\\{?(?://|/\\*)|[^\\n\"'`]*[;{}()]\\s*(?://|/\\*))\\s*(?:@ts-nocheck\\b|@ts-ignore\\b|biome-ignore\\b|oxlint-disable(?:-next-line|-line)?\\b)|^(?![^\\n]*https://)\\s*/\\*\\s*eslint-disable(?!-(?:next-line|line)\\b)\\b"
scope: "tool:edit(*.ts), tool:write(*.ts), tool:edit(*.tsx), tool:write(*.tsx), tool:edit(*.js), tool:write(*.js), tool:edit(*.jsx), tool:write(*.jsx), tool:edit(*.mjs), tool:write(*.mjs), tool:edit(*.cjs), tool:write(*.cjs)"
tier: block
interruptMode: always
---

Do not add `@ts-nocheck`, `@ts-ignore`, `biome-ignore`, `oxlint-disable`, or
file-wide `/* eslint-disable */` without an external `https://...` issue or
specification URL on the same line.

Fix the root cause instead:

- For `@ts-nocheck` or `@ts-ignore`: fix the type mismatch, narrow unknown input
  with a type guard or Schema decoder, or update the declaration signature.
- For `biome-ignore`, `oxlint-disable`, or file-wide `eslint-disable`: resolve
  the reported lint defect directly in the code.
- If a verified upstream compiler or linter bug makes a suppression unavoidable,
  cite the external `https://...` bug or spec URL on the suppression line.
