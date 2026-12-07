import { Config, Effect, Redacted } from "effect"
import { CliError } from "effect/cli"
import { HttpClient, HttpClientRequest } from "effect/http"
import { type Day, YEAR } from "./calendar.ts"

/** An HttpClient scoped to this year's event and authenticated with your AoC session cookie. */
export const aocClient = Effect.gen(function*() {
  const session = yield* Config.Redacted("AOC_SESSION").pipe(
    Effect.mapError((cause) =>
      new CliError.UserError({
        cause,
        userMessage: "Set AOC_SESSION in .env to your adventofcode.com `session` cookie (see README)."
      })
    )
  )
  const userAgent = yield* Config.String("AOC_USER_AGENT").pipe(
    Config.withDefault("advent-of-code-2026 effect scaffold (personal use)")
  )
  const client = yield* HttpClient.HttpClient
  return client.pipe(
    HttpClient.mapRequest((request) =>
      request.pipe(
        HttpClientRequest.prependUrl(`https://adventofcode.com/${YEAR}`),
        HttpClientRequest.setHeaders({
          cookie: `session=${Redacted.value(session)}`,
          "user-agent": userAgent
        })
      )
    ),
    HttpClient.filterStatusOk
  )
})

export const fetchPuzzlePage = (day: Day) =>
  Effect.flatMap(aocClient, (client) => client.get(`/day/${day}`)).pipe(
    Effect.flatMap((response) => response.text)
  )

export const fetchInput = (day: Day) =>
  Effect.flatMap(aocClient, (client) => client.get(`/day/${day}/input`)).pipe(
    Effect.flatMap((response) => response.text)
  )

export const submitAnswer = (day: Day, level: 1 | 2, answer: string) =>
  Effect.flatMap(aocClient, (client) =>
    client.execute(
      HttpClientRequest.post(`/day/${day}/answer`).pipe(
        HttpClientRequest.bodyUrlParams({ level: String(level), answer })
      )
    )).pipe(Effect.flatMap((response) => response.text))
