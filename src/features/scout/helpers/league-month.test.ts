import { describe, expect, it } from "vitest"

import {
  champions,
  daysLeft,
  monthEnd,
  monthPoints,
  monthStart,
  rankMembers
} from "@/features/scout/helpers/league-month"

const at = (value: string) => new Date(value)

describe("months", () => {
  it("starts on the first day in UTC and crosses the year", () => {
    expect(monthStart(at("2026-11-29T23:30:00-05:00"))).toBe("2026-11-01")
    expect(monthStart(at("2026-11-30T23:30:00-05:00"))).toBe("2026-12-01")
    expect(monthStart(at("2027-01-15T00:00:00Z"), -1)).toBe("2026-12-01")
    expect(monthEnd("2026-12-01").toISOString()).toBe("2027-01-01T00:00:00.000Z")
  })

  it("counts the days left, today included", () => {
    expect(daysLeft("2026-11-01", at("2026-11-29T10:00:00Z"))).toBe(2)
    expect(daysLeft("2026-11-01", at("2026-11-30T23:59:00Z"))).toBe(1)
    expect(daysLeft("2026-11-01", at("2026-12-01T00:00:00Z"))).toBe(0)
  })
})

describe("monthPoints", () => {
  it("caps each day and skips other months", () => {
    const days = [
      { date: "2026-10-31", count: 9 },
      { date: "2026-11-01", count: 64 },
      { date: "2026-11-02", count: 3 },
      { date: "2026-11-30", count: 0 }
    ]
    expect(monthPoints(days, "2026-11-01")).toBe(13)
  })
})

describe("rankMembers", () => {
  it("shares ranks on equal points and puts unknown points last", () => {
    const ranked = rankMembers([
      { login: "c", points: null },
      { login: "b", points: 10 },
      { login: "a", points: 10 },
      { login: "d", points: 0 }
    ])
    expect(ranked.map(({ login, rank }) => [login, rank])).toEqual([
      ["a", 1],
      ["b", 1],
      ["d", 3],
      ["c", 4]
    ])
  })
})

describe("champions", () => {
  it("names everyone with the top points", () => {
    expect(champions([{ points: 5 }, { points: 5 }, { points: 1 }])).toHaveLength(2)
  })

  it("has none when nobody scored or one person was alone", () => {
    expect(champions([{ points: 0 }, { points: null }])).toEqual([])
    expect(champions([{ points: 50 }])).toEqual([])
  })
})
