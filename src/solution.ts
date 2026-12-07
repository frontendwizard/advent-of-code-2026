import { Data, Effect } from "effect"

export type Answer = string | number | bigint

export type Part = (input: string) => Effect.Effect<Answer, unknown>

export class NotImplemented extends Data.TaggedError("NotImplemented") {}

export const notImplemented = Effect.fail(new NotImplemented())
