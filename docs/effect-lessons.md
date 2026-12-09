# Effect lessons

What I've learned about [Effect](https://effect.website) while solving Advent of Code 2026, one concept at a time. Each lesson has the idea, a small example on an unrelated problem, and where it showed up in my own solutions. Every example here compiles and runs on Effect 4.1.7.

| # | Lesson | First used |
| --- | --- | --- |
| 1 | [What an Effect is](#1-what-an-effect-is) | Day 1 |
| 2 | [Effects compose with `yield*`](#2-effects-compose-with-yield) | Day 1 |
| 3 | [Not everything should be an Effect](#3-not-everything-should-be-an-effect) | Day 1 |
| 4 | [`pipe` and `Order`](#4-pipe-and-order) | Day 1 |
| 5 | [`Schema`: describe input instead of checking it](#5-schema-describe-input-instead-of-checking-it) | Day 1 |
| 6 | [`Schema.Literals`: one list of allowed values](#6-schemaliterals-one-list-of-allowed-values) | Day 2 |
| 7 | [Consecutive pairs with `Array.window`](#7-consecutive-pairs-with-arraywindow) | Day 2 |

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

## 6. `Schema.Literals`: one list of allowed values

`Schema.Literals([...])` accepts exactly the listed values. The same definition gives you the runtime check, the union type, and the ordered list itself.

```ts
import { Schema } from "effect"

const Size = Schema.Literals(["s", "m", "l"])
type Size = typeof Size.Type          // "s" | "m" | "l"

Size.literals                          // readonly ["s", "m", "l"], the exact tuple
const rank = (size: Size) => Size.literals.indexOf(size)
rank("m")                              // 1

Schema.decodeUnknownEffect(Schema.Array(Size))("sml".split(""))  // ["s", "m", "l"]
Schema.decodeUnknownEffect(Schema.Array(Size))("smx".split(""))  // SchemaError: Expected "s" | "m" | "l", at [2]
```

- A schema checks values one at a time, so split the string into characters first.
- `indexOf` can't return -1 inside `rank`: the parameter is typed `Size`, and the parser already rejected anything else. Code after the parser doesn't need to check values again.
- `Schema.is(Size)` is a type guard for checking one value in an `if`.

Things that tripped me up:

- **`toBe` vs `toEqual`.** `toBe` checks identity (`===`), so two arrays with the same contents never match. Use `toEqual` for arrays and objects.
- **`Effect<Effect<...>>` means a missing `yield*`.** Returning the decoder's Effect without `yield*` makes the outer Effect succeed with another Effect instead of its value. `expect` takes anything, so only running the test caught it.
- **Destructuring can be `undefined`.** With `noUncheckedIndexedAccess`, `const [first] = lines` is `string | undefined`. Narrow it (`if (first === undefined) return yield* new MyError()`) or default it (`const [first = ""] = lines`). Don't silence it with `!`.

- **Restating the list.** At one point the color order was written in three places: the schema, a string in `getDistance`, and a hand-derived `rvbgyo` for part 2. Read the order from `.literals`, and derive anything else from functions you already have. The part 2 order became `Order.flip(Order.mapInput(Order.Number, (w) => getDistance(start, w)))`, which is the story's "furthest first" rule written as an `Order`.

**In my day 2:** `Waypoint = Schema.Literals([...])` is the parser, the `Waypoint` type, and the color order that `getDistance` counts with.

## 7. Consecutive pairs with `Array.window`

`Array.window(n)` gives every overlapping run of `n` neighbors. With `n = 2` you get each `[previous, current]` pair, typed as an exact pair, so there's no index arithmetic and no `| undefined`.

```ts
import { Array, Number, pipe } from "effect"

const readings: ReadonlyArray<number> = [120, 80, 200, 150]
const climb = (from: number, to: number) => Math.max(0, to - from)

pipe(
  readings,
  Array.prepend(0),                           // start at sea level: [0, 120, 80, 200, 150]
  Array.window(2),                            // [[0,120], [120,80], [80,200], [200,150]]
  Array.map(([from, to]) => climb(from, to)), // [120, 0, 120, 0]
  Number.sumAll                               // 240
)
```

- **`Array.prepend(start)`** turns "the first step is special" into an ordinary pair.
- **Peek inside a pipeline** with a step that logs and passes the value on: `(xs) => { console.log(xs); return xs }`. `pipe` calls each function on the previous result, so any function works as a step.
- `Array.zipWith(xs, Array.drop(xs, 1), f)` does the same thing without building the pairs.

Things that tripped me up:

- **Order of steps matters.** Prepending the start before sorting sorts the start too, so it's no longer first.
- **Passing examples can be a coincidence.** Three of four part 2 examples passed with the wrong order. The one that failed was the useful signal, so test every example the story gives.

**In my day 2:** part 1 is prepend, window, map, sum. Part 2 is the same pipeline after sorting the program with an `Order`.

## Testing habits

Not Effect-specific, but each one cost me a debugging round on day 1:

- **Expected values come from the story.** Copy the answer the puzzle gives for its example. Never work it out yourself, or the test only checks your assumption.
- **Test success and failure.** A parser that rejects everything passes every rejection test. Pair them with a test that valid input decodes.
- **Assert why something failed**, not only that it failed: `expect(error.message).toContain("Expected an integer")`.
- **Commit when green**, so a refactor that goes sideways has a known-good point to return to.
