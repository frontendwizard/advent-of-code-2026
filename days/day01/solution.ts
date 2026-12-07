import { Array, Effect, Number, Order, pipe, Record, Schema } from "effect";

const Id = Schema.FiniteFromString.check(
  Schema.isInt(),
  Schema.isGreaterThan(0),
);
const Ids = Schema.Array(Id);

export const parseIds = Effect.fn("parseIds")(function* (input: string) {
  const lines = input.split("\n").filter((line) => line.trim() !== "");
  return yield* Schema.decodeUnknownEffect(Ids)(lines);
});

type IdCount = { readonly id: number; readonly count: number };

const idCountToArray = (ids: ReadonlyArray<number>) => {
  const occurrences = ids.reduce(
    (acc, num) => {
      acc[num] = (acc[num] || 0) + 1;
      return acc;
    },
    {} as Record<number, number>,
  );

  return pipe(
    Record.toEntries(occurrences),
    Array.map(([id, count]) => ({ id: Number.Number(id), count })),
  );
};

const byCount = Order.mapInput(Order.Number, ({ count }: IdCount) => count);

const multiplyOfTop = (
  idCounts: ReadonlyArray<IdCount>,
  order: Order.Order<IdCount>,
  n: number,
) =>
  pipe(
    idCounts,
    Array.sort(order),
    Array.take(n),
    Array.map((idCount) => idCount.id),
    Number.multiplyAll,
  );

export const part1 = Effect.fn("day01.part1")(function* (input: string) {
  const ids = yield* parseIds(input);
  const idCountArray = idCountToArray(ids);

  return multiplyOfTop(idCountArray, Order.flip(byCount), 3);
});

export const part2 = Effect.fn("day01.part2")(function* (input: string) {
  const ids = yield* parseIds(input);
  const idCountArray = idCountToArray(ids);

  return multiplyOfTop(idCountArray, byCount, 3);
});
