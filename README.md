# Advent of Code 2026 🎄

My solutions to [Advent of Code 2026](https://adventofcode.com/2026), written in TypeScript with [Effect](https://effect.website).

Every year I pick something to learn along the way. This year it's Effect: each puzzle is a small program that parses untrusted input, can fail, and computes an answer, which makes it good practice for typed errors, `Schema`, `pipe`, and the rest of the Effect toolkit. The puzzles are mine to solve. An AI assistant tutors me on Effect but doesn't write solutions; the rules it follows are in [`CLAUDE.md`](CLAUDE.md).

What I've learned so far is written up in [Effect lessons](docs/effect-lessons.md).

## Progress

| Day | Puzzle | Part 1 | Part 2 |
| --- | --- | :---: | :---: |
| [1](days/day01/solution.ts) | [Dusty Shed](https://adventofcode.com/2026/day/1) | ⭐ | ⭐ |
| [2](days/day02/solution.ts) | [Fulminating Farmland](https://adventofcode.com/2026/day/2) | ⭐ | ⭐ |

## What a solution looks like

Each day is a folder with a `solution.ts` that exports two Effects, one per part:

```ts
import { Effect } from "effect"

export const part1 = Effect.fn("day01.part1")(function*(input: string) {
  const ids = yield* parseIds(input) // fails with a typed SchemaError on bad input
  // ...
  return answer
})
```

`yield*` unwraps an Effect, errors show up in the type instead of as thrown exceptions, and pure helpers stay plain functions. Tests use [`@effect/vitest`](https://www.npmjs.com/package/@effect/vitest) against the example from each story.

## Running it

You need [mise](https://mise.jdx.dev) (or Node 24 and pnpm 10) and your own Advent of Code account.

```sh
mise install
pnpm install
cp .env.example .env   # paste your adventofcode.com `session` cookie
```

Then the daily loop:

```sh
pnpm aoc fetch            # download story, input, and example for every unlocked day
pnpm test day03           # example tests in watch mode
pnpm aoc run 3            # both parts against your input, with timings
pnpm aoc submit 1 3       # submit part 1 of day 3
```

The day defaults to the latest unlocked puzzle. `pnpm aoc` is a small Effect CLI in [`src/`](src) built on `effect/cli` and `effect/http`.

## Layout

```
days/dayNN/
  solution.ts        part1 and part2
  solution.test.ts   example tests
  puzzle.md          the story as Markdown   (not committed)
  input.txt          my puzzle input         (not committed)
  example.txt        the story's example     (not committed)
src/                 the aoc CLI: fetch, run, submit
```

Puzzle text, inputs, and the downloaded example files stay out of the repo because [Advent of Code asks](https://adventofcode.com/2026/about#faq_copying) that they not be redistributed. Run `pnpm aoc fetch` with your own session to get them.
