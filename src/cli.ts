import { NodeRuntime, NodeServices } from "@effect/platform-node"
import { Clock, Console, Duration, Effect, FileSystem, Layer, Option, Path } from "effect"
import { Argument, CliError, Command } from "effect/cli"
import { FetchHttpClient } from "effect/http"
import { type Day, dayDir, LAST_DAY, unlockedDays } from "./calendar.ts"
import { fetchInput, fetchPuzzlePage, submitAnswer } from "./client.ts"
import { firstCodeBlock, puzzleToMarkdown, responseText } from "./html.ts"
import { NotImplemented, type Part } from "./solution.ts"
import { solutionTemplate, testTemplate } from "./templates.ts"

const fail = (message: string) => Effect.fail(new CliError.UserError({ cause: message, userMessage: message }))

const unlocked = Effect.map(Clock.currentTimeMillis, unlockedDays)

const resolveDay = (day: Option.Option<number>) =>
  Effect.gen(function*() {
    const days = yield* unlocked
    const chosen = Option.getOrElse(day, () => days.at(-1) ?? 0)
    if (chosen < 1 || chosen > LAST_DAY) return yield* fail(`Day must be between 1 and ${LAST_DAY}.`)
    if (!days.includes(chosen)) return yield* fail(`Day ${chosen} is not unlocked yet.`)
    return chosen
  })

const dayArg = Argument.Int("day").pipe(
  Argument.withDescription("Puzzle day. Defaults to the latest unlocked day."),
  Argument.optional
)

const writeIfMissing = Effect.fn(function*(file: string, contents: () => string) {
  const fs = yield* FileSystem.FileSystem
  if (yield* fs.exists(file)) return false
  yield* fs.writeFileString(file, contents())
  return true
})

const refreshPuzzle = Effect.fn(function*(day: Day) {
  const fs = yield* FileSystem.FileSystem
  const page = yield* fetchPuzzlePage(day)
  yield* fs.writeFileString(`${dayDir(day)}/puzzle.md`, puzzleToMarkdown(page))
  return page
})

const setUpDay = Effect.fn(function*(day: Day, options: { readonly refreshPuzzle: boolean }) {
  const fs = yield* FileSystem.FileSystem
  const dir = dayDir(day)
  yield* fs.makeDirectory(dir, { recursive: true })

  const hasPuzzle = yield* fs.exists(`${dir}/puzzle.md`)
  const hasExample = yield* fs.exists(`${dir}/example.txt`)
  const page = options.refreshPuzzle || !hasPuzzle || !hasExample ? yield* refreshPuzzle(day) : undefined
  if (page !== undefined) yield* writeIfMissing(`${dir}/example.txt`, () => firstCodeBlock(page) ?? "")

  const hasInput = yield* fs.exists(`${dir}/input.txt`)
  if (!hasInput) yield* fs.writeFileString(`${dir}/input.txt`, yield* fetchInput(day))

  yield* writeIfMissing(`${dir}/solution.ts`, () => solutionTemplate(day))
  yield* writeIfMissing(`${dir}/solution.test.ts`, () => testTemplate(day))

  yield* Console.log(`day ${day}: ${dir}${page ? " (puzzle refreshed)" : ""}${hasInput ? "" : " (input downloaded)"}`)
})

const fetchCommand = Command.make(
  "fetch",
  { day: dayArg },
  ({ day }) =>
    Option.match(day, {
      onNone: () =>
        Effect.flatMap(unlocked, (days) => Effect.forEach(days, (d) => setUpDay(d, { refreshPuzzle: false }))),
      onSome: () => Effect.flatMap(resolveDay(day), (d) => setUpDay(d, { refreshPuzzle: true }))
    })
).pipe(
  Command.withDescription(
    "Download the story and input and scaffold a solution. With a day, re-downloads that day's story (e.g. to see part 2). Without one, sets up every unlocked day that is missing."
  )
)

const loadParts = Effect.fn(function*(day: Day) {
  const path = yield* Path.Path
  const fs = yield* FileSystem.FileSystem
  const file = path.resolve(dayDir(day), "solution.ts")
  if (!(yield* fs.exists(file))) return yield* fail(`No ${dayDir(day)}/solution.ts. Run \`pnpm aoc fetch ${day}\` first.`)
  const url = yield* path.toFileUrl(file)
  const module = yield* Effect.promise(() => import(url.href) as Promise<Partial<Record<string, Part>>>)
  const input = yield* fs.readFileString(path.resolve(dayDir(day), "input.txt"))
  return { 1: module.part1, 2: module.part2, input }
})

const solve = Effect.fn(function*(day: Day, level: 1 | 2) {
  const parts = yield* loadParts(day)
  const part = parts[level]
  if (!part) return Option.none()
  return yield* part(parts.input).pipe(
    Effect.timed,
    Effect.map(([duration, answer]) => Option.some({ answer: String(answer), duration })),
    Effect.catchIf((error) => error instanceof NotImplemented, () => Effect.succeedNone)
  )
})

const levelArg = Argument.ChoiceWithValue("part", [["1", 1], ["2", 2]] as const).pipe(
  Argument.withDescription("1 or 2")
)

const runCommand = Command.make(
  "run",
  { day: dayArg },
  ({ day }) =>
    Effect.gen(function*() {
      const d = yield* resolveDay(day)
      for (const level of [1, 2] as const) {
        const result = yield* solve(d, level)
        yield* Option.match(result, {
          onNone: () => Console.log(`day ${d} part ${level}: not implemented`),
          onSome: ({ answer, duration }) =>
            Console.log(`day ${d} part ${level}: ${answer}  (${Duration.toMillis(duration).toFixed(2)} ms)`)
        })
      }
    })
).pipe(Command.withDescription("Run both parts against your input."))

const submitCommand = Command.make(
  "submit",
  { level: levelArg, day: dayArg },
  ({ day, level }) =>
    Effect.gen(function*() {
      const d = yield* resolveDay(day)
      const result = yield* solve(d, level)
      if (Option.isNone(result)) return yield* fail(`Day ${d} part ${level} is not implemented yet.`)
      const { answer } = result.value
      yield* Console.log(`Submitting day ${d} part ${level}: ${answer}`)
      const reply = responseText(yield* submitAnswer(d, level, answer))
      yield* Console.log(reply)
      if (reply.startsWith("That's the right answer")) {
        yield* refreshPuzzle(d)
        yield* Console.log(`Updated ${dayDir(d)}/puzzle.md`)
      }
    })
).pipe(Command.withDescription("Run a part against your input and submit the answer. Usage: submit <part> [day]"))

const aoc = Command.make("aoc").pipe(
  Command.withDescription("Advent of Code 2026 helper"),
  Command.withSubcommands([fetchCommand, runCommand, submitCommand])
)

Command.run(aoc, { version: "2026" }).pipe(
  Effect.provide(Layer.mergeAll(NodeServices.layer, FetchHttpClient.layer)),
  NodeRuntime.runMain
)
