import { describe, expect, it } from "vitest"

import type { Season } from "@/features/scout/helpers/season"
import {
  seasonBrag,
  seasonHeadline,
  seasonRanking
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

const card = (login: string, ovr: number, country?: string) =>
  ({ login, ovr, country }) as unknown as ListPlayer

describe("seasonRanking", () => {
  it("ranks by rating overall and inside the card's country, ties sharing a place", () => {
    const all = [
      card("a", 90, "TR"),
      card("b", 80, "US"),
      card("c", 80, "TR"),
      card("me", 80, "TR")
    ]
    expect(seasonRanking(card("me", 80, "TR"), all)).toEqual({
      overall: 2,
      total: 4,
      country: { code: "TR", rank: 2, total: 3 }
    })
  })
})

describe("seasonBrag", () => {
  it("shows a place while it is a small number", () => {
    expect(seasonBrag({ overall: 27, total: 1620, country: null })).toEqual({
      kind: "place",
      rank: 27,
      country: null
    })
    expect(
      seasonBrag({ overall: 415, total: 1620, country: { code: "TR", rank: 45, total: 469 } })
    ).toEqual({ kind: "place", rank: 45, country: "TR" })
  })

  it("falls back to the better percentage, and hides a weak one", () => {
    expect(
      seasonBrag({ overall: 623, total: 1620, country: { code: "TR", rank: 102, total: 469 } })
    ).toEqual({ kind: "top", percent: 22, country: "TR" })
    expect(
      seasonBrag({ overall: 954, total: 1620, country: { code: "TR", rank: 189, total: 469 } })
    ).toBeNull()
  })

  it("ignores a country too small to rank in", () => {
    expect(
      seasonBrag({ overall: 700, total: 1620, country: { code: "RU", rank: 1, total: 2 } })
    ).toBeNull()
  })
})
