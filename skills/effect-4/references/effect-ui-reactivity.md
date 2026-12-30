# `effect/reactivity` & `effect/ui` (Effect 4.2)

Verified against `effect@4.2.0` (`node_modules/effect/dist/reactivity/` and `node_modules/effect/dist/ui/`). Both subpaths are marked `@stability unstable` in 4.2 — verify unfamiliar options in the `.d.ts` files or via `context7`.

## `effect/reactivity`

Exported modules: `AsyncResult`, `Atom`, `AtomHttpApi`, `AtomRef`, `AtomRegistry`, `AtomRpc`, `Hydration`, `Reactivity`.

### Core primitives

- **`Atom`**: reactive state / derived values (`Atom.make`, `Atom.fn`, `Atom.fnSync`, `Atom.pull`, `Atom.family`, `Atom.subscriptionRef`, `Atom.map`, `Atom.mapResult`, `Atom.withReactivity`, `Atom.withFallback`, `Atom.withEquality`, `Atom.keepAlive`, `Atom.autoDispose`).
- **`AsyncResult`**: explicit async lifecycle state:
  - Constructors: `AsyncResult.initial(waiting?)`, `AsyncResult.success(value, opts?)`, `AsyncResult.fail(error, opts?)`, `AsyncResult.failure(cause, opts?)`, `AsyncResult.fromExit(exit)`, `AsyncResult.waitingFrom(previous)`.
  - Guards: `isInitial`, `isNotInitial`, `isSuccess`, `isFailure`, `isWaiting`, `isInterrupted`.
  - Readers: `AsyncResult.value` (`Option<A>`), `AsyncResult.error` (`Option<E>`), `AsyncResult.cause`, `AsyncResult.getOrElse`, `AsyncResult.getOrThrow`.
- **`AtomRef`**: fine-grained mutable reactive reference (`AtomRef.make(value)`, `AtomRef.collection(items)`).
- **`Reactivity`**: process-local invalidation registry connecting writes to dependent reads (it does not cache values itself):
  - `Reactivity.mutation`, `Reactivity.query`, `Reactivity.stream`, `Reactivity.invalidate(keys)`, `Reactivity.layer`.
  - Batch invalidations so dependent queries/streams rerun after the write finishes.

## `effect/ui`

Exported modules: `Command`, `Component`, `Feature`, `Head`, `MessageLog`, `Mount`, `Query`, `QueryPersistence`, `Renderer`, `Route`, `Router`, `RouterStack`, `Subscription`, `UiAtom`, `UiSchema`, `UiStruct`, `Validation`, `View`, `Virtualizer`.

### Elm-style component model

A component is a value with Schemas for `props`, `model`, `message`, and `events`, plus pure `init`, `update`, and `view`. A component's `R` lists only the Commands, Queries, and feature services it uses — never their implementation dependencies.

```ts
import { Command, Component, UiSchema } from "effect/ui"
import { Schema } from "effect"

const Todo = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  done: Schema.Boolean
})

const TodoItemMessage = UiSchema.TaggedEnum({
  ClickedToggle: {},
  ClickedSave: {}
})

const TodoItemEvents = UiSchema.TaggedEnum({
  Toggled: { done: Schema.Boolean }
})

class SaveTodo extends Command.Service<SaveTodo>()("todos/SaveTodo", {
  args: Todo,
  success: Schema.Void
}) {}

const TodoItem = Component.define({
  name: "TodoItem",
  props: Schema.Struct({ todo: Todo }),
  model: Schema.Null,
  message: TodoItemMessage,
  events: TodoItemEvents
}).make({
  init: () => null,

  update: {
    ClickedToggle: ($) =>
      $.emit(TodoItemEvents.Toggled({ done: !$.props.todo.done })),

    ClickedSave: ($) =>
      $.run(SaveTodo.make($.props.todo).pipe(Command.asNoop))
  },

  view: (h) =>
    h.el(
      "li",
      h.el("button").on("click", TodoItemMessage.ClickedToggle()).children(
        h.props.todo.done ? "[x]" : "[ ]"
      ),
      h.el("span", h.props.todo.title),
      h.el("button").on("click", TodoItemMessage.ClickedSave()).children("save"),
      h.isRunning(SaveTodo) ? " saving" : ""
    )
})
```

### Rules that prevent bugs

- **Stateless models use `Schema.Null`**: set `model: Schema.Null` and `init: () => null`. Never use `Schema.Struct({})` (TypeScript treats `{}` as any non-nullish value).
- **Use `UiSchema.TaggedEnum`** for messages, events, and exclusive UI phases. It provides `Schema.TaggedUnion` plus constructors, `is(tag)`, and `match`.
- **Name UI messages as past-tense facts** (`ClickedSave`, `SubmittedSlideForm`, `FailedSaveDeck`). Reserve imperative names (`SaveDeck`, `DeleteTodo`) for `Command`s.
- **Commands carry side effects as data**:
  - `Command.make(name, { args }, body)` for work needing only framework services (infallible).
  - `Command.Service<Self>()(key, { args, success, error, invalidates })` for work reaching external services; bind with `.toLayer(fnOrEffect)`.
  - A `Command` whose body leaves a typed error is `Unmatched` and rejected by `$.run`. Handle failures with `Effect.match` into a message (e.g., `FailedSave`), or use `Command.match`, `Command.map`, or `Command.asNoop` (`Component.noop`) for reusable/silent commands.
  - Obtain current time and random values inside the Command's `Effect` and return them in the message — never inside `init`, `update`, or Command argument builders.
- **Keep `update` scannable**: put a blank line between handlers in the `update` object and between cases of a `match` inside a handler.
- **Queries & Mounts**:
  - `Query` supports `refetchInterval` as a `Duration.Input` or callback `(result, args) => Duration.Input | undefined`. Write sub-second intervals as Duration strings (`"500 millis"`), never bare numbers under `1000`.
  - `Mount.make(name, { args }, (node, args, changes) => Effect)` attaches DOM/canvas work to committed elements via `onMount`. Return `Component.noop` when silent, or use `Mount.makeStream` for streaming widgets.

### Local-first / event-log pattern (LiveStore-style)

When building local-first or synced views on top of Effect:
- Model every write as a `Schema`-validated event appended through a `Command.Service` with `invalidates` reactivity keys.
- Derive read models purely from the event log / queries, keeping optimistic UI state explicitly tagged (separate from confirmed server state).
- Keep `update` pure and replayable so `MessageLog` traces and story tests reproduce exact state transitions.

### Testing `effect/ui`

- `effect/ui/testing`: `Case`, `Locator`, `Play`, `Scene`, `Steps`, `Story`, `TestHost`, `TestQuery`.
  - Story/Scene tests inspect issued Commands without running real side effects; use `resolve` / `fail` to drive responses into `update`.
- `effect/ui/html/testing`: `BrowserCase`, `HtmlLocator`, `HtmlPlay`, `HtmlScene`, `Ssr`, `TestAnimationFrames`, `TestFiles`, `TestGlobalEvents`, `TestHtmlHost`, `TestImages`, `TestMediaQueries`.
