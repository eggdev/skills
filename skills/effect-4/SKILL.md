---
name: effect-4
description: "Write, refactor, or debug verified `effect@4.2.0` TypeScript services, layers, `Schema.TaggedError`, `effect/reactivity`, and `effect/ui`."
---

# Effect 4.2 Coding Guide

Target the installed `effect@4.2.0` APIs directly. Do not fall back to Effect 3 or early v4-beta signatures from memory:

| Outdated / wrong | Verified `effect@4.2.0` |
| --- | --- |
| `Context.Tag` / `ServiceMap.Service` | `Context.Service<Self, Shape>()("@app/Name")` |
| `Schema.TaggedErrorClass` | `Schema.TaggedError<Self>()("Tag", { ... })` |
| `effect/unstable/http` | `effect/http` (also `effect/http-api`, `effect/rpc`, `effect/sql`, `effect/ai`, `effect/cli`, `effect/cluster`, `effect/eventlog`, `effect/workflow`, `effect/workers`) |
| `Schema.Literal("a", "b")` | `Schema.Literals(["a", "b"])` |
| `Schema.Union(A, B)` | `Schema.Union([A, B])` |
| `Schema.decodeUnknown` | `Schema.decodeUnknownEffect` / `Schema.encodeEffect` |
| `Effect.catchAll` | `Effect.catch` |

When an API signature is unfamiliar, check `node_modules/effect/dist/<module>.d.ts` or query the `context7` MCP server before writing code.

For `effect/reactivity` (`Atom`, `AsyncResult`, `AtomRef`, `Reactivity`) and `effect/ui` (`Component`, `Command`, `Query`, `Mount`, `UiSchema`, testing), read [references/effect-ui-reactivity.md](./references/effect-ui-reactivity.md).

## 1. Sequencing & Pipes

- Use `Effect.gen` when two or more effects run sequentially and a later step reads an earlier result. Use `Option.gen` / `Result.gen` the same way instead of nested `flatMap` callbacks.
- Use `Effect.fn("Service.method")` for named effectful functions to get call-site tracing and spans. Pass a second argument (`flow(...)`) for cross-cutting concerns like retries and timeouts.
- Bind each `yield*` to a named variable on its own statement before using it inside an object literal, array literal, argument list, or ternary branch.
- Keep whole-effect wrappers (`Effect.provide`, `Effect.catchTag`, `Effect.retry`, `Effect.timeout`, `Effect.withSpan`, `Effect.orDie`) outside the generator body.
- Match call style to step count:
  - **One step**: direct data-first call (`Option.match(maybeUser, { ... })`, `Effect.orDie(eff)`). Keep `.pipe(step)` only on multi-line subjects such as an `Effect.gen` body.
  - **Two or more steps**: one `pipe(value, step1, step2)` of data-last steps. Never nest transformation calls inside out.

```ts
// Avoid: nested flatMap + ambient Date.now()
const run = (id: UserId) =>
  users.findById(id).pipe(
    Effect.flatMap((user) =>
      emails.send(user.email, "Hi").pipe(Effect.map(() => ({ user, at: Date.now() })))
    )
  )

// Prefer: named Effect.fn, bound yields, wrapper outside
const welcomeUser = Effect.fn("welcomeUser")(
  function* (id: UserId) {
    const user = yield* users.findById(id)
    const now = yield* Clock.currentTimeMillis
    yield* emails.send(user.email, "Hi")
    return { user, at: now }
  },
  Effect.timeout("5 seconds")
)
```

## 2. Services & Layers

- Define service contracts with `Context.Service` and unique `@app/...` keys.
- Service methods return `Effect.Effect<A, E>` with `R = never`. Resolve dependencies inside `Layer.effect`, not in method signatures.
- Expose layers as static readonly properties (`layer`, `testLayer`, `postgresLayer`) or module constants.
- Provide layers once at the entrypoint (`program.pipe(Effect.provide(appLayer))`), composed with `Layer.provideMerge` / `Layer.merge`.
- **Memoization rule**: store parameterized layer constructors (`Postgres.layer({ url })`) in a module-level constant before referencing them in multiple places; Effect memoizes layers by reference identity.
- **Wrapping large Promise SDKs**: expose a `use` callback wrapping `Effect.tryPromise` so callers automatically get interruption (`AbortSignal`) and uniform tagged error mapping, adding typed convenience methods for frequent operations.

```ts
import { Context, Effect, Layer, Schema } from "effect"

class NotFound extends Schema.TaggedError<NotFound>()("NotFound", {
  id: Schema.String
}) {}

class Users extends Context.Service<
  Users,
  {
    readonly findById: (id: string) => Effect.Effect<User, NotFound>
  }
>()("@app/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* () {
      const db = yield* Database

      const findById = Effect.fn("Users.findById")(function* (id: string) {
        const rows = yield* db.query("select * from users where id = ?", [id])
        const row = rows[0]
        if (!row) return yield* new NotFound({ id })
        return row
      })

      return { findById }
    })
  )
}
```

## 3. Errors vs Defects

- Give each distinct failure reason its own `Schema.TaggedError` carrying actionable data (`SnapshotGap { expectedSequence, receivedSequence }`), not a single shared error type distinguished by message strings. Render human-readable copy where the error is displayed.
- `Schema.TaggedError` instances are yieldable: `yield* new NotFound({ id })` fails directly inside `Effect.gen`.
- Wrap unknown third-party errors strictly at the boundary with `Effect.tryPromise` / `Effect.try` and `Schema.Defect()`.
- Recover selectively with `Effect.catchTag` or `Effect.catchTags`. Use `Effect.orDie` for unrecoverable bugs or required boot config; do not catch defects except at top-level crash/logging boundaries.

```ts
class ApiError extends Schema.TaggedError<ApiError>()("ApiError", {
  endpoint: Schema.String,
  cause: Schema.Defect()
}) {}

const fetchJson = (endpoint: string) =>
  Effect.tryPromise({
    try: (signal) => fetch(endpoint, { signal }).then((res) => res.json()),
    catch: (cause) => new ApiError({ endpoint, cause })
  })
```

## 4. Data Modeling & Exhaustive Dispatch

- Define records with `Schema.Class` or `Schema.Struct`; brand meaningful primitives (`Schema.String.pipe(Schema.brand("UserId"))`, `Port`, `Email`).
- Model mutually exclusive workflow phases as a `Schema.Union` of `Schema.TaggedClass` variants (or `UiSchema.TaggedEnum` in UI code) with phase-specific fields on each variant so impossible states cannot exist.
- Use `Option<A>` and `Schema.Option(A)` for absent values and possibly missing lookups in application models. Keep `null` / `Schema.NullOr` only at external wire, database, or host boundaries, converting to `Option` on decode.
- Parse and serialize JSON strings in one step with `Schema.fromJsonString(MySchema)` plus `Schema.decodeUnknownEffect` / `Schema.encodeEffect`.
- **No `switch` on closed unions**: use the union's own `.match` / `$match`, a typed handler record, or `Match.tagsExhaustive` / `Match.value(...).pipe(Match.tag(...), Match.exhaustive)`. For intentionally partial matches, name the fallback explicitly.

## 5. Imports, Time & Randomness

- Keep Effect module names that collide with JS globals unaliased (`import { Array, Record } from "effect"`). Qualify native globals with `globalThis` (`globalThis.Array.isArray(x)`, `globalThis.Record<string, number>`).
- Never call `Date.now()`, `new Date()`, `Math.random()`, `crypto.randomUUID()`, or `crypto.randomBytes()` inside Effect workflows or UI `init`/`update`/Command arg builders.
  - Read time through `Clock.currentTimeMillis` or `DateTime.now`.
  - Generate random values through `Random` or `SecureRandom` (from `effect/crypto`, provided via `SecureRandom.layerWebCrypto` in Node/browsers).

## 6. Testing

- With `@effect/vitest`, prefer `it.effect` (provides `TestContext` / `TestClock` and automatically closes scoped resources). Use `it.live` only when real wall-clock time is required.
- Advance virtual time deterministically with `TestClock.adjust("10 seconds")` on forked fibers (`Effect.forkChild` + `Fiber.join`).
- Provide a fresh test layer inside each `it.effect` with `Effect.provide(testLayer)` so state never leaks between tests. Reserve `it.layer` for expensive shared resources such as database containers.
- Match the repository's existing test runner (e.g., `bun test <path>` when the repo uses Bun instead of Vitest).

## 7. Verification Loop

1. Run the repo's typechecker (e.g., `tsgo` / `@effect/tsgo` / `tsc --noEmit`).
2. Run targeted tests for the modified area first, then the repo's validation gate if requested.
3. Run the repo's linter (e.g., `oxlint`) on modified `.ts` files.
4. For any `effect@4.2.0` symbol you are not certain of, confirm in `node_modules/effect/dist/` or via `context7` MCP rather than guessing.
