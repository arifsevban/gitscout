import { describe, expect, it } from "vitest"

import type { Season } from "@/features/scout/helpers/season"
import {
  seasonFieldRank,
  seasonHeadline,
  seasonRival
} from "@/features/scout/helpers/season-highlight"
import type { ListPlayer } from "@/features/scout/types/player.types"

const weeks = (active: number, total = 48) =>
  Array.from({ length: total }, (_, index) => ({
    start: `2026-01-${String((index % 28) + 1).padStart(2, "0")}`,
    count: index < active ? 5 : 0
  }))

const season = (overrides: Partial<Season> = {}): Season => ({
  year: 2026,
  through: "2026-12-02",
  contributions: 800,
  previous: 900,
  reviews: null,
  activeDays: 120,
  daysCounted: 336,
  weeks: weeks(30),
  activeWeeks: 30,
  longestStreak: 7,
  longestBreak: 20,
  weekendShare: 0.2,
  peakWeek: { start: "2026-10-05", count: 60 },
  monthly: Array.from({ length: 12 }, () => 0),
  bestMonth: 9,
  weekdays: Array.from({ length: 7 }, () => 0),
  ...overrides
})

const career = [
  { year: 2020, total: 300 },
  { year: 2025, total: 900 },
  { year: 2026, total: 800 }
]

describe("seasonHeadline", () => {
  it("calls a record year the best one", () => {
    expect(seasonHeadline(season({ contributions: 2047, previous: 851 }), career)).toEqual({
      kind: "best"
    })
  })

  it("never calls a tiny year a record, and counts the years instead", () => {
    const quiet = season({ contributions: 12, previous: 3 })
    expect(seasonHeadline(quiet, [{ year: 2018, total: 3 }])).toEqual({ kind: "years", years: 9 })
  })

  it("praises growth that isn't a record", () => {
    const record = [{ year: 2016, total: 6000 }, ...career]
    expect(seasonHeadline(season({ contributions: 1000, previous: 900 }), record)).toEqual({
      kind: "bigger"
    })
  })

  it("finds something positive in a year that went down", () => {
    expect(seasonHeadline(season({ longestStreak: 85 }), career)).toEqual({
      kind: "streak",
      days: 85
    })
    expect(seasonHeadline(season({ activeWeeks: 48, weeks: weeks(48) }), career)).toEqual({
      kind: "every-week"
    })
    expect(seasonHeadline(season({ activeWeeks: 41, weeks: weeks(41) }), career)).toEqual({
      kind: "weeks",
      weeks: 41,
      total: 48
    })
    expect(
      seasonHeadline(season({ peakWeek: { start: "2026-08-03", count: 212 } }), career)
    ).toEqual({ kind: "peak-week", count: 212 })
    expect(seasonHeadline(season(), career)).toEqual({ kind: "contributions", count: 800 })
  })

  it("greets a first year", () => {
    expect(seasonHeadline(season(), [{ year: 2026, total: 800 }])).toEqual({ kind: "first" })
  })
})

const card = (login: string, ovr: number, country?: string, position = "Frontend") =>
  ({ login, ovr, ovrExact: ovr, country, position }) as unknown as ListPlayer

describe("seasonFieldRank", () => {
  // 30 Turkish Frontend developers rated 60-89, so the country has enough of them to rank in.
  const turkish = Array.from({ length: 30 }, (_, index) => card(`tr${index}`, 60 + index, "TR"))

  it("ranks among the field's developers in the player's country, ties sharing a place", () => {
    const me = card("me", 85, "TR")
    const all = [...turkish, me, card("us", 99, "US"), card("be", 95, "TR", "Backend")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 31,
      country: "TR"
    })
  })

  it("falls back to the whole field when the country has too few developers in it", () => {
    const me = card("me", 85, "IS")
    const all = [...turkish, me, card("is2", 70, "IS")]
    expect(seasonFieldRank(me, all)).toEqual({
      position: "Frontend",
      rank: 5,
      total: 32,
      country: null
    })
  })

  it("ranks without a country among the whole field", () => {
    const me = card("me", 85)
    expect(seasonFieldRank(me, [...turkish, me])).toMatchObject({ country: null, total: 31 })
  })
})

describe("seasonRival", () => {
  const me = card("me", 80, "TR")
  const all = [me, card("trClose", 76, "TR"), card("usCloser", 80.5, "US"), card("de", 79, "DE")]

  it("picks a rival in Türkiye on a Turkish page for a player there", () => {
    expect(seasonRival(me, all, "tr")).toEqual({ player: all[1], local: true })
  })

  it("picks among everyone on an English page", () => {
    expect(seasonRival(me, all, "en")).toMatchObject({ local: false })
    expect(seasonRival(me, all, "en")?.player.login).not.toBe("trClose")
  })

  it("keeps the global pick for players outside Türkiye, whatever the language", () => {
    const de = card("de2", 79, "DE")
    expect(seasonRival(de, [...all, de], "tr")).toMatchObject({ local: false })
  })

  it("falls back to everyone when Türkiye has nobody else in the field", () => {
    const lonely = card("lonely", 70, "TR", "Data")
    const other = card("dataUs", 71, "US", "Data")
    expect(seasonRival(lonely, [lonely, other], "tr")).toEqual({ player: other, local: false })
  })
})
