import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { readFileSync } from "node:fs";
import { parseProgram, part1, part2 } from "./solution.ts";

// The story's first code block, saved by `pnpm aoc fetch`. Check it really is the example input.
const example = readFileSync(new URL("./example.txt", import.meta.url), "utf8");

describe("day 02", () => {
  it.effect("parseProgram succeeds", () =>
    Effect.gen(function* () {
      expect(yield* parseProgram("obbvb\n")).toEqual(["o", "b", "b", "v", "b"]);
    }),
  );

  // part1 example tests
  it.effect.each([
    { program: "obbvb\n", distance: 16 },
    { program: "roygbv\n", distance: 11 },
    { program: "vbgyor\n", distance: 30 },
    { program: "vvvvvv\n", distance: 35 },
  ])("part1: $program adds up to $distance", ({ program, distance }) =>
    Effect.gen(function* () {
      expect(yield* part1(program)).toBe(distance);
    }),
  );

  // part2 example tests
  it.effect.each([
    { program: "rybryb\n", distance: 32 },
    { program: "vrvbvg\n", distance: 33 },
    { program: "groovyyoyo\n", distance: 55 },
    { program: "roygbvroygbvroygbv\n", distance: 103 },
  ])("part2: $program adds up to $distance", ({ program, distance }) =>
    Effect.gen(function* () {
      expect(yield* part2(program)).toBe(distance);
    }),
  );
});
