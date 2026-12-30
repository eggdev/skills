---
description: "Never name a Cloudflare Worker or deployment sidecar-style (e.g. foo-v2, foo-new, foo-rewrite) in wrangler configs; evolve the existing service name in place."
condition: "(?m)(?:^\\s*\"name\"\\s*:\\s*\"|^\\s*name\\s*=\\s*\")[A-Za-z0-9._-]+-(?:v[2-9]\\d*|new|rewrite|sidecar|old|bak|legacy)\""
scope: "tool:edit(wrangler*), tool:write(wrangler*)"
tier: block
interruptMode: always
---

Do not create a sidecar `-v2`, `-new`, `-rewrite`, or `-legacy` Worker or
deployment name in `wrangler` config when evolving an existing product.

Instead:

- Deploy updates to the original service name (e.g. `fond`, not `fond-v2`).
- Keep migrations, bindings, and git history moving forward in the existing
  service unless the user explicitly asks for a parallel deployment.
