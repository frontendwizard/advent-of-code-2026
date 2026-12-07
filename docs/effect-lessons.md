# Effect lessons

What I've learned about [Effect](https://effect.website) while solving Advent of Code 2026, one concept at a time. Each lesson has the idea, a small example on an unrelated problem, and where it showed up in my own solutions. Every example here compiles and runs on Effect 4.1.7.

| # | Lesson | First used |
| --- | --- | --- |
| 1 | [What an Effect is](#1-what-an-effect-is) | Day 1 |
| 2 | [Effects compose with `yield*`](#2-effects-compose-with-yield) | Day 1 |
| 3 | [Not everything should be an Effect](#3-not-everything-should-be-an-effect) | Day 1 |
| 4 | [`pipe` and `Order`](#4-pipe-and-order) | Day 1 |
| 5 | [`Schema`: describe input instead of checking it](#5-schema-describe-input-instead-of-checking-it) | Day 1 |

Coming up when a puzzle needs them: services and layers, concurrency, and `Stream`.

## 1. What an Effect is

An `Effect<A, E, R>` is a description of a program:

- `A` is the value it succeeds with.
- `E` is the errors it can fail with, tracked in the type instead of thrown.
- `R` is the services it needs. It's `never` when it needs none.

Building an Effect runs nothing. It runs when something executes it: `Effect.runPromise`, a test runner like `it.effect`, or a CLI.

```ts
import { Data, Effect } from "effect"

class TooCold extends Data.TaggedError("TooCold")<{ readonly celsius: number }> {}

const checkTemp = (celsius: number) =>
  Effect.gen(function*() {
    console.log("checking", celsius)
    if (celsius < 0) return yield* new TooCold({ celsius })
    return `${celsius}°C is fine`
  })

const program = checkTemp(-5)   // Effect<string, TooCold, never>
console.log("built, nothing ran yet")
await Effect.runPromise(program) // only now does "checking -5" print
```

- `Effect.gen` with `function*` reads like `async`/`await`, with `yield*` in the place of `await`.
- `return yield* new TooCold(...)` fails. A `Data.TaggedError` can be yielded directly, and it stops the generator like `throw`, except that the type checker knows about it.
- `_tag` identifies the error, so you can handle it with `Effect.catchTag("TooCold", ...)`.
- `Effect.fn("name")(function*(arg) {...})` is `Effect.gen` with parameters and a name for stack traces.

**In tests:** `Effect.flip` swaps success and failure, so `const error = yield* Effect.flip(program)` gives you the typed error to assert on.

## 2. Effects compose with `yield*`

`yield*` on an Effect inside another Effect gives you its value, and its error type flows up automatically. There's no `try`/`catch` and no manual error passing.

```ts
import { Data, Effect, Number } from "effect"

class BadPrice extends Data.TaggedError("BadPrice")<{ readonly line: string }> {}

const parsePrices = Effect.fn("parsePrices")(function*(input: string) {
  const lines = input.split("\n").filter((line) => line.trim() !== "")
  return yield* Effect.forEach(lines, (line) =>
    Effect.fromOption(Number.parse(line.trim()), () => new BadPrice({ line })))
})

const total = Effect.fn("total")(function*(input: string) {
  const prices = yield* parsePrices(input)
  return prices.reduce((sum, p) => sum + p, 0)
})
// total: (input: string) => Effect<number, BadPrice>
```

`total` never mentions `BadPrice`, yet it's in its type. `Effect.forEach` stops at the first failure.

**In my day 1:** one `parseIds` shared by both parts. Part 2 got the parser and its error type in one line.

## 3. Not everything should be an Effect

Use an Effect when code can fail, does I/O, or needs a service. Everything else stays a plain function, called normally from inside a generator.

```ts
import { Effect, Schema } from "effect"

const Temps = Schema.Array(Schema.FiniteFromString)

const average = (xs: ReadonlyArray<number>) => xs.reduce((a, b) => a + b, 0) / xs.length

const report = Effect.fn("report")(function*(input: string) {
  const temps = yield* Schema.decodeUnknownEffect(Temps)(input.trim().split("\n")) // can fail: yield*
  return average(temps)                                                           // plain: just call it
})
```

Wrapping pure code in `Effect.fn` buys nothing but a tracing name, and costs a `yield*` at every call.

**In my day 1:** counting and sorting became plain functions. Only parsing and the two parts are Effects.

## 4. `pipe` and `Order`

`pipe(x, f, g, h)` is `h(g(f(x)))`, read top to bottom. The `effect` data modules (`Array`, `Record`, `Number`, `Order`, `Option`) are designed for it, and they return new values instead of mutating.

An `Order<A>` is a reusable comparison between two `A`s:

- `Order.mapInput(Order.Number, (p) => p.score)` compares by a field.
- `Order.flip(order)` reverses it.
- `Order.combine(first, second)` breaks ties with `second`.

```ts
import { Array, Number, Order, pipe } from "effect"

type Player = { readonly name: string; readonly score: number }

const byScore = Order.mapInput(Order.Number, (p: Player) => p.score)

const scoreOfFirst = (players: ReadonlyArray<Player>, order: Order.Order<Player>, n: number) =>
  pipe(players, Array.sort(order), Array.take(n), Array.map((p) => p.score), Number.sumAll)

scoreOfFirst(players, Order.flip(byScore), 2) // best two
scoreOfFirst(players, byScore, 2)             // worst two
```

Things that tripped me up:

- **An `Order` compares items, not collections.** To sort a `Record`, turn it into rows first: `pipe(Record.toEntries(table), Array.map(([name, score]) => ({ name, score })))`.
- **Object keys are always strings.** `Record.toEntries` on a `Record<number, number>` gives `["57", 3]`, so convert the key back with `Number(...)`.
- **It's `Order.flip`**, not `Order.reverse`, in Effect 4.

**In my day 1:** one `byCount`. Part 1 passes `Order.flip(byCount)` and part 2 passes `byCount`.

## 5. `Schema`: describe input instead of checking it

A `Schema` describes a shape once. From it you get a decoder that returns an `Effect<A, SchemaError>`, the TypeScript type (`typeof MySchema.Type`), and error messages that say what failed and where.

```ts
import { Effect, Schema } from "effect"

const Quantity = Schema.FiniteFromString.check(Schema.isInt(), Schema.isGreaterThan(0))
const Quantities = Schema.Array(Quantity) // typeof Quantities.Type = ReadonlyArray<number>

const parseOrder = Effect.fn("parseOrder")(function*(input: string) {
  const lines = input.split("\n").filter((line) => line.trim() !== "")
  return yield* Schema.decodeUnknownEffect(Quantities)(lines)
})
```

| Input | Result |
| --- | --- |
| `"3\n12\n"` | `[3, 12]` |
| `"3\nmany\n"` | `SchemaError`: Expected a finite number, at [1] |
| `"3\n2.5\n"` | `SchemaError`: Expected an integer, at [1] |
| `"3\n-4\n"` | `SchemaError`: Expected a value greater than 0, at [1] |

Decoding runs in order and stops at the first failure: first the transformation (`FiniteFromString` turns the string into a number), then each `.check`. That's why `"many"` never reaches the integer check.

Things that tripped me up:

- **`Schema.Number` vs `Schema.FiniteFromString`.** `Schema.Number` checks that a value already *is* a number, so it rejects every string. TypeScript can't catch this, because `decodeUnknownEffect` takes `unknown` on purpose.
- **Schemas decode to read-only types.** A function that receives decoded data should accept `ReadonlyArray<number>`, not `number[]`.
- `Number.parse` accepts `"2.5"` and `"NaN"`. A schema with `isInt()` doesn't.

For structured lines, `Schema.TemplateLiteralParser([Schema.Int, "x", Schema.Int])` parses `"2x3"` into `[2, "x", 3]`.

**In my day 1:** `Ids = Schema.Array(Id)` replaced the hand-written parser and its custom error.

## Testing habits

Not Effect-specific, but each one cost me a debugging round on day 1:

- **Expected values come from the story.** Copy the answer the puzzle gives for its example. Never work it out yourself, or the test only checks your assumption.
- **Test success and failure.** A parser that rejects everything passes every rejection test. Pair them with a test that valid input decodes.
- **Assert why something failed**, not only that it failed: `expect(error.message).toContain("Expected an integer")`.
- **Commit when green**, so a refactor that goes sideways has a known-good point to return to.
