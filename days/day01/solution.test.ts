import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { readFileSync } from "node:fs";
import { part1, part2, parseIds } from "./solution.ts";

// The story's first code block, saved by `pnpm aoc fetch`.
const example = readFileSync(new URL("./example.txt", import.meta.url), "utf8");

describe("day 01", () => {
  // Remove .skip and fill in the expected answer from the story.
  it.effect("part 1 solves the example", () =>
    Effect.gen(function* () {
      expect(yield* part1(example)).toBe(186276);
    }),
  );

  it.effect("parseIds rejects invalid numbers", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(parseIds("57\nnope\n"));
      expect(error._tag).toBe("SchemaError");
      expect(error.message).toContain("Expected a finite number");
    }),
  );

  it.effect("parseIds rejects non integers", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(parseIds("57\n3.14\n"));
      expect(error._tag).toBe("SchemaError");
      expect(error.message).toContain("Expected an integer");
    }),
  );

  it.effect("part 2 solves the example", () =>
    Effect.gen(function* () {
      expect(yield* part2(example)).toBe(193050);
    }),
  );
});
