export const YEAR = 2026
export const LAST_DAY = 12

export type Day = number

export const pad = (day: Day) => String(day).padStart(2, "0")

export const dayDir = (day: Day) => `days/day${pad(day)}`

// Puzzles unlock at midnight US Eastern (UTC-5).
export const unlockedDays = (now: number): ReadonlyArray<Day> =>
  Array.from({ length: LAST_DAY }, (_, i) => i + 1).filter(
    (day) => Date.UTC(YEAR, 11, day, 5) <= now
  )
