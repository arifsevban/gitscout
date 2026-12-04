import { describe, expect, it } from "vitest"

import type { Season } from "@/features/scout/helpers/season"
import {
  calendarBands,
  dailyCell,
  dailyLevels,
  readsAsAchievement,
  seasonRepos,
  seasonStorySlideMs,
  seasonStorySlides,
  storyFigureSize,
  storyScreenName
} from "@/features/scout/helpers/season-story"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

const stat = (key: string, value: number) => ({ key, value })

const CARD = {
  login: "octocat",
  positionBreakdown: {
    languages: [
      { name: "TypeScript", share: 0.61 },
      { name: "JavaScript", share: 0.32 },
      { name: "HTML", share: 0.03 }
    ]
  },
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
  streakSpan: { start: "2026-10-01", end: "2026-10-25" },
  peakDay: { date: "2026-11-12", count: 40 },
  daily: [],
  longestBreak: 6,
  weekendShare: 0.2,
  peakWeek: { start: "2026-11-01", count: 180 },
  monthly: [10, 20, 0, 40, 50, 60, 70, 80, 90, 100, 520, 30],
  bestMonth: 10,
  weekdays: [300, 280, 310, 412, 290, 250, 209]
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
    fieldRank: { position: "Frontend", rank: 7, total: 210, country: "TR" },
    rival: { ...CARD, login: "rival", name: "Rival" },
    rivalLocal: true,
    languageRank: { language: "TypeScript", rank: 12, total: 480 },
    repos: ["gitscout", "virastack/start"],
    ...overrides
  }) as SeasonReport

describe("seasonStorySlides", () => {
  it("tells the year, how it was worked, with what and where the player stands, then the card", () => {
    expect(seasonStorySlides(report()).map((slide) => slide.kind)).toEqual([
      "open",
      "volume",
      "month",
      "weekday",
      "rhythm",
      "career",
      "languages",
      "place",
      "rival",
      "finale"
    ])
  })

  it("picks the busiest month and weekday, and the main languages above the noise", () => {
    const slides = seasonStorySlides(report())
    expect(slides.find((slide) => slide.kind === "month")).toMatchObject({ best: 10 })
    expect(slides.find((slide) => slide.kind === "weekday")).toMatchObject({ best: 3 })
    expect(slides.find((slide) => slide.kind === "languages")).toEqual({
      kind: "languages",
      languages: [
        { name: "TypeScript", share: 0.61 },
        { name: "JavaScript", share: 0.32 }
      ]
    })
  })

  it("adds the language place as a second line only when it reads as an achievement", () => {
    const language = (languageRank: SeasonReport["languageRank"]) => {
      const place = seasonStorySlides(report({ languageRank })).find(
        (slide) => slide.kind === "place"
      )
      return place?.kind === "place" ? place.language : undefined
    }
    expect(language({ language: "TypeScript", rank: 9, total: 120 })).toEqual({
      name: "TypeScript",
      rank: 9
    })
    expect(language({ language: "TypeScript", rank: 90, total: 120 })).toBeNull()
    expect(language({ language: "TypeScript", rank: 150, total: 1000 })).not.toBeNull()
    expect(language({ language: "TypeScript", rank: 400, total: 1000 })).toBeNull()
    expect(language(null)).toBeNull()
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

  it("shows the place in the player's field, and leaves out one that isn't worth showing", () => {
    const place = seasonStorySlides(report()).find((slide) => slide.kind === "place")
    expect(place).toMatchObject({ position: "Frontend", rank: 7, total: 210, country: "TR" })
    const low = report({
      fieldRank: { position: "Frontend", rank: 800, total: 1000, country: null }
    })
    expect(seasonStorySlides(low).map((slide) => slide.kind)).not.toContain("place")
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
      fieldRank: { position: "Frontend", rank: 900, total: 1000, country: null },
      rival: null,
      languageRank: null,
      repos: [],
      player: { ...CARD, positionBreakdown: { languages: [] } } as unknown as SeasonReport["player"]
    })
    const slides = seasonStorySlides(quiet)
    expect(slides.map((slide) => slide.kind)).toEqual(["open", "finale"])
    // The summary then has nothing to list but still shows the card.
    expect(slides.at(-1)).toEqual({ kind: "finale", facts: [] })
  })
})

describe("seasonStorySlideMs", () => {
  it("gives screens with a sentence to read more time than a single number", () => {
    expect(seasonStorySlideMs("volume")).toBe(6000)
    expect(seasonStorySlideMs("rhythm")).toBe(6000)
    expect(seasonStorySlideMs("languages")).toBe(8000)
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

describe("seasonRepos", () => {
  it("keeps the three most committed repos, the player's own by short name and others with the owner", () => {
    expect(
      seasonRepos(
        [
          { repo: "virastack/start", commits: 40 },
          { repo: "OmerGulcicek/site", commits: 90 },
          { repo: "other/tool", commits: 5 },
          { repo: "omergulcicek/old", commits: 0 },
          { repo: "virastack/virastack.com", commits: 60 }
        ],
        "omergulcicek"
      )
    ).toEqual(["site", "virastack/virastack.com", "virastack/start"])
  })
})

describe("summary", () => {
  it("lists what the story showed plus the repos, in pairs under the year's count", () => {
    const finale = seasonStorySlides(report()).at(-1)
    expect(finale?.kind === "finale" ? finale.facts.map((fact) => fact.kind) : []).toEqual([
      "contributions",
      "month",
      "weekday",
      "streak",
      "place",
      "languages",
      "repos"
    ])
    expect(storyScreenName("finale")).toBe("summary")
    expect(storyScreenName("place")).toBe("place")
  })
})

describe("place and weekday thresholds", () => {
  it("shows a place within the top quarter, or within the top ten of a small pool", () => {
    expect(readsAsAchievement({ rank: 250, total: 1000 })).toBe(true)
    expect(readsAsAchievement({ rank: 251, total: 1000 })).toBe(false)
    expect(readsAsAchievement({ rank: 9, total: 20 })).toBe(true)
    expect(readsAsAchievement({ rank: 11, total: 30 })).toBe(false)
  })

  it("leaves out a weekday that doesn't stand out from the rest", () => {
    const flat = report({ season: { ...SEASON, weekdays: [100, 100, 100, 105, 100, 100, 100] } })
    expect(seasonStorySlides(flat).map((slide) => slide.kind)).not.toContain("weekday")
  })

  it("shows up to five languages from 2% of the code, and the summary lists the same ones", () => {
    const languages = [
      { name: "JavaScript", share: 0.3 },
      { name: "TypeScript", share: 0.25 },
      { name: "HTML", share: 0.2 },
      { name: "CSS", share: 0.05 },
      { name: "PHP", share: 0.04 },
      { name: "Go", share: 0.03 },
      { name: "Rust", share: 0.02 },
      { name: "Python", share: 0.019 }
    ]
    const slides = seasonStorySlides(
      report({
        player: { ...CARD, positionBreakdown: { languages } } as unknown as SeasonReport["player"]
      })
    )
    const screen = slides.find((slide) => slide.kind === "languages")
    expect(
      screen?.kind === "languages" ? screen.languages.map((language) => language.name) : []
    ).toEqual(["JavaScript", "TypeScript", "CSS", "PHP", "Go"])
    const finale = slides.at(-1)
    expect(
      finale?.kind === "finale" ? finale.facts.find((fact) => fact.kind === "languages") : undefined
    ).toEqual({ kind: "languages", names: ["JavaScript", "TypeScript", "CSS", "PHP", "Go"] })
  })

  it("keeps a language at exactly 2% and drops one just under it", () => {
    const languages = [
      { name: "TypeScript", share: 0.9 },
      { name: "Go", share: 0.02 },
      { name: "Rust", share: 0.0199 }
    ]
    const screen = seasonStorySlides(
      report({
        player: { ...CARD, positionBreakdown: { languages } } as unknown as SeasonReport["player"]
      })
    ).find((slide) => slide.kind === "languages")
    expect(
      screen?.kind === "languages" ? screen.languages.map((language) => language.name) : []
    ).toEqual(["TypeScript", "Go"])
  })

  describe("on a Frontend card", () => {
    const shown = (languages: { name: string; share: number }[], position = "Frontend") => {
      const card = { ...CARD, position, positionBreakdown: { languages } }
      const slides = seasonStorySlides(
        report({
          card: card as unknown as SeasonReport["card"],
          player: card as unknown as SeasonReport["player"]
        })
      )
      const screen = slides.find((slide) => slide.kind === "languages")
      return screen?.kind === "languages" ? screen.languages : []
    }

    it("leaves out a language at 5% or less", () => {
      expect(
        shown([
          { name: "JavaScript", share: 0.6 },
          { name: "PHP", share: 0.05 }
        ]).map((language) => language.name)
      ).toEqual(["JavaScript"])
    })

    it("keeps a language with a real share", () => {
      expect(
        shown([
          { name: "JavaScript", share: 0.6 },
          { name: "PHP", share: 0.18 }
        ]).map((language) => language.name)
      ).toEqual(["JavaScript", "PHP"])
    })

    it("folds style sheet languages into one CSS line before the cut", () => {
      const languages = shown([
        { name: "TypeScript", share: 0.7 },
        { name: "CSS", share: 0.03 },
        { name: "SCSS", share: 0.03 }
      ])
      expect(languages.map((language) => language.name)).toEqual(["TypeScript", "CSS"])
      expect(languages[1]?.share).toBeCloseTo(0.06)
    })

    it("leaves other positions as they were: 2% and no folding", () => {
      expect(
        shown(
          [
            { name: "Go", share: 0.6 },
            { name: "PHP", share: 0.05 },
            { name: "CSS", share: 0.03 },
            { name: "SCSS", share: 0.03 }
          ],
          "Backend"
        )
      ).toEqual([
        { name: "Go", share: 0.6 },
        { name: "PHP", share: 0.05 },
        { name: "CSS", share: 0.03 }
      ])
    })
  })

  it("lists only languages the site ranks, leaving file types out", () => {
    const languages = seasonStorySlides(report()).find((slide) => slide.kind === "languages")
    expect(languages).toEqual({
      kind: "languages",
      languages: [
        { name: "TypeScript", share: 0.61 },
        { name: "JavaScript", share: 0.32 }
      ]
    })
  })
})

describe("dailyLevels", () => {
  it("keeps quiet days blank and shades active days by their place among the active ones", () => {
    expect(dailyLevels([0, 1, 2, 3, 4, 0, 300])).toEqual([0, 1, 1, 2, 3, 0, 4])
  })

  it("leaves a year without contributions blank", () => {
    expect(dailyLevels([0, 0, 0])).toEqual([0, 0, 0])
  })
})

describe("dailyCell", () => {
  it("puts days in Monday-first rows, one column a week", () => {
    // 1 January 2026 is a Thursday.
    expect(dailyCell(0, 2026)).toEqual({ column: 0, row: 3 })
    expect(dailyCell(4, 2026)).toEqual({ column: 1, row: 0 })
    expect(dailyCell(364, 2026)).toEqual({ column: 52, row: 3 })
  })
})

describe("calendarBands", () => {
  it("splits the year into three bands of four months that cover every day once", () => {
    const bands = calendarBands(2026)
    expect(bands.map((band) => [band.firstDay, band.endDay])).toEqual([
      [0, 120],
      [120, 243],
      [243, 365]
    ])
    // January 2026 starts on a Thursday, so May 1 (a Friday) shares its week with April's last days.
    expect(bands[0]).toMatchObject({ firstColumn: 0, columns: 18 })
    expect(bands[1]).toMatchObject({ firstColumn: 17, columns: 19 })
    expect(bands[1]?.months.map((month) => month.month)).toEqual([4, 5, 6, 7])
    expect(bands[0]?.months[0]).toEqual({ month: 0, column: 0 })
  })
})
