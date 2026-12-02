import { describe, expect, it } from "vitest"

import type { Season } from "@/features/scout/helpers/season"
import {
  seasonStorySlideMs,
  seasonStorySlides,
  storyFigureSize,
  strongestStat
} from "@/features/scout/helpers/season-story"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

const stat = (key: string, value: number) => ({ key, value })

const CARD = {
  login: "octocat",
  name: "The Octocat",
  ovr: 78,
  rarity: "gold",
  country: "TR",
  stats: {
    act: stat("act", 80),
    imp: stat("imp", 60),
    com: stat("com", 55),
    rep: stat("rep", 88),
    con: stat("con", 88),
    exp: stat("exp", 70)
  }
} as unknown as ListPlayer

const weeks = (active: number, total = 48) =>
  Array.from({ length: total }, (_, index) => ({
    start: `2026-${String(Math.floor(index / 4) + 1).padStart(2, "0")}-0${(index % 4) + 1}`,
    count: index < active ? 20 : 0
  }))

const SEASON: Season = {
  year: 2026,
  through: "2026-12-02",
  contributions: 2051,
  previous: 851,
  reviews: null,
  activeDays: 220,
  daysCounted: 336,
  weeks: weeks(44),
  activeWeeks: 44,
  longestStreak: 25,
  longestBreak: 6,
  weekendShare: 0.2,
  peakWeek: { start: "2026-11-01", count: 180 },
  monthly: Array.from({ length: 12 }, () => 0),
  bestMonth: 10
}

const report = (overrides: Partial<SeasonReport> = {}): SeasonReport =>
  ({
    player: CARD,
    card: CARD,
    season: SEASON,
    final: false,
    generatedAt: "2026-12-02T00:00:00Z",
    career: [
      { year: 2019, total: 300 },
      { year: 2025, total: 851 },
      { year: 2026, total: 2051 }
    ],
    standing: { pool: { scope: "all" }, size: 100, aheadShare: 0.9 },
    ranking: { overall: 27, total: 1620, country: { code: "TR", rank: 4, total: 469 } },
    rival: { ...CARD, login: "rival", name: "Rival" },
    ...overrides
  }) as SeasonReport

describe("seasonStorySlides", () => {
  it("tells a full season from the opening to the card", () => {
    expect(seasonStorySlides(report()).map((slide) => slide.kind)).toEqual([
      "open",
      "volume",
      "rhythm",
      "career",
      "card",
      "place",
      "rival",
      "finale"
    ])
  })

  it("calls a record year a record and counts the years from the first active one", () => {
    const career = seasonStorySlides(report()).find((slide) => slide.kind === "career")
    expect(career).toMatchObject({ record: true, growth: 141, nth: 8 })
  })

  it("hides a fall while the season is still running, and shows it once it closes", () => {
    const lower = report({
      season: { ...SEASON, contributions: 700 },
      career: [
        { year: 2019, total: 300 },
        { year: 2025, total: 851 },
        { year: 2026, total: 700 }
      ]
    })
    expect(seasonStorySlides(lower).find((slide) => slide.kind === "career")).toMatchObject({
      growth: null,
      record: false
    })
    const closed = { ...lower, final: true }
    expect(seasonStorySlides(closed).find((slide) => slide.kind === "career")).toMatchObject({
      growth: -18
    })
  })

  it("ranks in the pool the brag picked", () => {
    const place = seasonStorySlides(
      report({
        ranking: { overall: 415, total: 1620, country: { code: "TR", rank: 45, total: 469 } }
      })
    ).find((slide) => slide.kind === "place")
    expect(place).toEqual({ kind: "place", rank: 45, total: 469, country: "TR" })
  })

  it("keeps a quiet year short and positive", () => {
    const quiet = report({
      season: {
        ...SEASON,
        contributions: 12,
        activeDays: 6,
        longestStreak: 2,
        activeWeeks: 4,
        weeks: weeks(4),
        peakWeek: { start: "2026-01-01", count: 5 }
      },
      career: [{ year: 2026, total: 12 }],
      ranking: { overall: 1500, total: 1620, country: null },
      rival: null
    })
    const slides = seasonStorySlides(quiet)
    expect(slides.map((slide) => slide.kind)).toEqual(["open", "card", "finale"])
    expect(slides.at(-1)).toMatchObject({ headline: { kind: "years", years: 1 } })
  })
})

describe("strongestStat", () => {
  it("picks the highest stat, the first printed on a tie", () => {
    expect(strongestStat(CARD)).toBe("rep")
  })
})

describe("seasonStorySlideMs", () => {
  it("gives screens with a sentence to read more time than a single number", () => {
    expect(seasonStorySlideMs("volume")).toBe(6000)
    expect(seasonStorySlideMs("rhythm")).toBe(6000)
    expect(seasonStorySlideMs("card")).toBe(8000)
    expect(seasonStorySlideMs("place")).toBe(8000)
    expect(seasonStorySlideMs("rival")).toBe(8000)
  })
})

describe("storyFigureSize", () => {
  // A figure fits when its characters, at most this many ems each, stay inside the frame's width.
  const fits = (text: string) => text.length * 0.68 * storyFigureSize(text) <= 100

  it("keeps short numbers large and shrinks long ones to fit", () => {
    expect(storyFigureSize("24")).toBe(48)
    expect(storyFigureSize("#111")).toBeLessThan(storyFigureSize("24"))
    for (const text of ["24", "1,855", "#1,234", "12,345,678", "#1,234,567"]) {
      expect(fits(text)).toBe(true)
    }
  })
})
