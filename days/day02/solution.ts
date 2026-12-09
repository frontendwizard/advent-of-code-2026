import { Array, Data, Effect, Number, Order, pipe, Schema } from "effect";
import { notImplemented } from "../../src/solution.ts";

const Waypoint = Schema.Literals(["r", "o", "y", "g", "b", "v"]);
type Waypoint = typeof Waypoint.Type;

class NoProgram extends Data.TaggedError("NoProgram") {}

const Program = Schema.Array(Waypoint);
export const parseProgram = Effect.fn("parseProgram")(function* (
  input: string,
) {
  const [programLine] = input.split("\n").filter((line) => line.trim() !== "");
  if (programLine === undefined) return yield* new NoProgram();
  return yield* Schema.decodeUnknownEffect(Program)(programLine.split(""));
});

const getDistance = (from: Waypoint, to: Waypoint) => {
  const rank = (waypoint: Waypoint) => Waypoint.literals.indexOf(waypoint);
  const distance = rank(to) - rank(from);
  if (distance <= 0) return distance + Waypoint.literals.length;
  return distance;
};

export const part1 = Effect.fn("day02.part1")(function* (input: string) {
  const program = yield* parseProgram(input);

  return pipe(
    program,
    Array.prepend(`r` as const),
    Array.window(2),
    Array.map(([from, to]) => getDistance(from, to)),
    Number.sumAll,
  );
});

const byDistanceFromR = Order.mapInput(Order.Number, (waypoint: Waypoint) =>
  getDistance(`r`, waypoint),
);

export const part2 = Effect.fn("day02.part2")(function* (input: string) {
  const program = yield* parseProgram(input);

  return pipe(
    program,
    Array.sort(Order.flip(byDistanceFromR)),
    Array.prepend(`r` as const),
    Array.window(2),
    Array.map(([from, to]) => getDistance(from, to)),
    Number.sumAll,
  );
});
