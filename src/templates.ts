import { type Day, pad } from "./calendar.ts"

export const solutionTemplate = (day: Day) => `import { Effect } from "effect"
import { notImplemented } from "../../src/solution.ts"

export const part1 = Effect.fn("day${pad(day)}.part1")(function*(input: string) {
  return yield* notImplemented
})

export const part2 = Effect.fn("day${pad(day)}.part2")(function*(input: string) {
  return yield* notImplemented
})
`

export const testTemplate = (day: Day) => `import { describe, expect, it } from "@effect/vitest"
import { Effect } from "effect"
import { readFileSync } from "node:fs"
import { part1, part2 } from "./solution.ts"

// The story's first code block, saved by \`pnpm aoc fetch\`. Check it really is the example input.
const example = readFileSync(new URL("./example.txt", import.meta.url), "utf8")

describe("day ${pad(day)}", () => {
  // Remove .skip and fill in the expected answer from the story.
  it.effect.skip("part 1 solves the example", () =>
    Effect.gen(function*() {
      expect(yield* part1(example)).toBe(undefined)
    }))

  it.effect.skip("part 2 solves the example", () =>
    Effect.gen(function*() {
      expect(yield* part2(example)).toBe(undefined)
    }))
})
`
