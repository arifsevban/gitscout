import { PLAYER_CARD_SIZE } from "@/features/scout/constants/card-size.constants"
import { LANGUAGE_SLUGS } from "@/features/scout/constants/language.constants"
import type { Language } from "@/features/scout/constants/language.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { CAREER_CHART_YEARS, careerRecord, seasonGrowth } from "@/features/scout/helpers/season"
import type { SeasonSpan, SeasonWeek } from "@/features/scout/helpers/season"
import type { ListPlayer, Position } from "@/features/scout/types/player.types"
import type { SeasonReport, YearlyTotal } from "@/features/scout/types/season.types"

/** Below this many contributions a count reads as a boast about very little; the story leaves it out. */
const MIN_VOLUME = 50
/** A month or weekday screen needs this many active months to be a picture rather than one bar. */
const MIN_ACTIVE_MONTHS = 2
/**
 * Languages under this share of the code are noise next to the main ones. Low on purpose: a second or
 * third language a developer really writes often sits around 3–5% next to a big main one.
 */
const MIN_LANGUAGE_SHARE = 0.02
/** As many as the languages screen and a half-width summary line hold at 375px. */
const MAX_LANGUAGES = 5
/** Style sheet languages: one craft for a Frontend developer, so they count as one CSS line. */
const STYLE_LANGUAGES = new Set(["CSS", "SCSS", "Sass", "Less", "Stylus"])
/**
 * For a Frontend card, a language at or under this share is a side note next to its main ones (a PHP
 * template, a build script), not part of what it builds with.
 */
const FRONTEND_LANGUAGE_SHARE = 0.05

type StoryLanguageShare = { name: string; share: number }

/**
 * The story's languages, largest first. Only languages the site lists and ranks; markup and file types
 * (HTML, Dockerfile) stay out. A Frontend card first folds its style sheet languages into one CSS line,
 * so SCSS counts even though the site doesn't rank it, and keeps only languages above 5%.
 */
function storyLanguages(
  languages: readonly StoryLanguageShare[],
  position: Position
): StoryLanguageShare[] {
  const frontend = position === "Frontend"
  const merged = frontend ? foldStyleLanguages(languages) : languages
  return merged
    .filter((language) =>
      frontend ? language.share > FRONTEND_LANGUAGE_SHARE : language.share >= MIN_LANGUAGE_SHARE
    )
    .filter((language) => language.name in LANGUAGE_SLUGS)
    .slice(0, MAX_LANGUAGES)
    .map(({ name, share }) => ({ name, share }))
}

function foldStyleLanguages(languages: readonly StoryLanguageShare[]): StoryLanguageShare[] {
  const styles = languages.filter((language) => STYLE_LANGUAGES.has(language.name))
  if (styles.length === 0) return [...languages]
  const css = { name: "CSS", share: styles.reduce((sum, language) => sum + language.share, 0) }
  return [...languages.filter((language) => !STYLE_LANGUAGES.has(language.name)), css].sort(
    (a, b) => b.share - a.share
  )
}
/** A place reads as an achievement within this share of its pool, or in a small pool within its top ten. */
const RANK_TOP_SHARE = 0.25
const RANK_TOP_PLACES = 10

/** Whether a place is worth a screen or a line: shared by the field place and the language place. */
export const readsAsAchievement = (place: { rank: number; total: number }) =>
  place.rank / place.total <= RANK_TOP_SHARE || place.rank <= RANK_TOP_PLACES

/** The busiest weekday needs to stand this far above the average day to be a finding. */
const WEEKDAY_PEAK_RATIO = 1.15
/** A streak this short or this few active days aren't worth a whole screen. */
const MIN_STREAK = 3
const MIN_ACTIVE_DAYS = 10

/** A language's share of the player's public code (0-1), biggest first. */
export type StoryLanguage = { name: string; share: number }

/**
 * One screen of the recap story. Every screen shows something the page or the card can back up. The year's
 * screens (volume, month, weekday, rhythm, career) count the calendar year; languages describe the player's
 * public code, and the place (in the player's field, with the language's as a second line) and the rival
 * the card as it is now.
 */
export type SeasonStorySlide =
  | { kind: "open" }
  | {
      kind: "volume"
      contributions: number
      activeWeeks: number
      weeks: SeasonWeek[]
      peak: SeasonWeek | null
    }
  | { kind: "month"; monthly: number[]; best: number }
  | { kind: "weekday"; weekdays: number[]; best: number }
  | {
      kind: "rhythm"
      streak: number
      span: SeasonSpan | null
      peakDay: { date: string; count: number } | null
      /** Contributions per day from 1 January; the daily calendar on a landscape screen. */
      daily: number[]
      year: number
      activeDays: number
      daysCounted: number
    }
  | {
      kind: "career"
      years: YearlyTotal[]
      /** Change against last year in whole percent; null when there is nothing fair to compare. */
      growth: number | null
      /** The season beat every earlier year. */
      record: boolean
      /** Which year on GitHub this is, counted from the first year with a contribution. */
      nth: number
    }
  | { kind: "languages"; languages: StoryLanguage[] }
  | {
      kind: "place"
      position: Position
      rank: number
      total: number
      /** The country the place is counted in; null among everyone in the field. */
      country: CountryCode | null
      /** The place among the main language's developers, as a second line when it reads well. */
      language: { name: Language; rank: number } | null
    }
  | {
      kind: "rival"
      rival: ListPlayer
      /** Picked among players in Türkiye (on a Turkish page) rather than everyone. */
      local: boolean
    }
  | { kind: "finale"; facts: SummaryFact[] }

export type SeasonStoryKind = SeasonStorySlide["kind"]

/**
 * One line of the closing summary, taken from a screen the story really shows; a screen that was left out
 * leaves its line out too.
 */
export type SummaryFact =
  | {
      kind: "contributions"
      value: number
      /** Weekly contributions from 1 January; the line beside the number. */
      weeks: number[]
    }
  | { kind: "streak"; value: number }
  | { kind: "month"; month: number }
  | { kind: "weekday"; day: number }
  | { kind: "languages"; names: string[] }
  | { kind: "place"; rank: number; position: Position; country: CountryCode | null }
  | { kind: "repos"; names: string[] }

/** Repos the summary lists: as many as one half-width line holds stacked. */
const MAX_SUMMARY_REPOS = 3

/**
 * The public repos with the most commits over the last year, most first. The player's own repos go by
 * their short name, an organisation's or someone else's keep the owner ("virastack/start"). The order says
 * which came first, so no share is shown.
 */
export function seasonRepos(
  repoCommits: readonly { repo: string; commits: number }[],
  login: string
): string[] {
  const own = `${login.toLowerCase()}/`
  return repoCommits
    .filter((item) => item.commits > 0)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, MAX_SUMMARY_REPOS)
    .map((item) =>
      item.repo.toLowerCase().startsWith(own) ? item.repo.slice(own.length) : item.repo
    )
}

/**
 * The summary's lines in reading order: the year's count across the top, then pairs (month and weekday,
 * streak and place, languages and repos), so a half line never stands alone when all are there.
 */
const SUMMARY_ORDER: readonly SummaryFact["kind"][] = [
  "contributions",
  "month",
  "weekday",
  "streak",
  "place",
  "languages",
  "repos"
]

/** The closing screen is the recap's summary; saved, it is named and counted as such. */
export function storyScreenName(
  kind: SeasonStoryKind
): Exclude<SeasonStoryKind, "finale"> | "summary" {
  return kind === "finale" ? "summary" : kind
}

function summaryFacts(
  slides: readonly SeasonStorySlide[],
  repos: readonly string[]
): SummaryFact[] {
  const fromSlides = slides.flatMap((slide): SummaryFact[] => {
    switch (slide.kind) {
      case "volume":
        return [
          {
            kind: "contributions",
            value: slide.contributions,
            weeks: slide.weeks.map((week) => week.count)
          }
        ]
      case "rhythm":
        return [{ kind: "streak", value: slide.streak }]
      case "month":
        return [{ kind: "month", month: slide.best }]
      case "weekday":
        return [{ kind: "weekday", day: slide.best }]
      case "languages":
        return [
          {
            kind: "languages",
            // Logos only, so all of the screen's languages fit one line.
            names: slide.languages.map((language) => language.name)
          }
        ]
      case "place":
        return [
          { kind: "place", rank: slide.rank, position: slide.position, country: slide.country }
        ]
      default:
        return []
    }
  })
  const facts: SummaryFact[] =
    repos.length > 0 ? [...fromSlides, { kind: "repos", names: [...repos] }] : fromSlides
  return facts.sort((a, b) => SUMMARY_ORDER.indexOf(a.kind) - SUMMARY_ORDER.indexOf(b.kind))
}

/** How long a screen stays: screens with a sentence to read get longer than a single number. */
const SLIDE_MS = 6000
const READING_SLIDE_MS = 8000
const READING_SLIDES: readonly SeasonStoryKind[] = ["languages", "place", "rival"]

export function seasonStorySlideMs(kind: SeasonStoryKind): number {
  return READING_SLIDES.includes(kind) ? READING_SLIDE_MS : SLIDE_MS
}

/** Width of one character of the story's display figures, in ems; digits and "#" stay under it. */
const FIGURE_EM = 0.68
/** Share of the frame's width a big number may take, and the largest it may get. */
const FIGURE_SPAN = 92
const FIGURE_MAX = 48

/**
 * The font size of a big story number, in container width units, so it fills the frame without
 * overflowing: "24" stays large, "#1,234,567" shrinks to fit.
 */
export function storyFigureSize(text: string): number {
  return Math.min(FIGURE_MAX, Math.floor(FIGURE_SPAN / (Math.max(1, text.length) * FIGURE_EM)))
}

function firstYear(career: readonly YearlyTotal[], year: number): number {
  return Math.min(year, ...career.filter((entry) => entry.total > 0).map((entry) => entry.year))
}

/**
 * The story's screens for one season, in order. Screens without real data are left out, so a quiet year
 * gets a short story that is still all good news; it always opens on the season and ends on the card.
 */
export function seasonStorySlides(report: SeasonReport): SeasonStorySlide[] {
  const { season, career, fieldRank, rival, rivalLocal, final, player, languageRank } = report
  const busy = season.contributions >= MIN_VOLUME
  // The year → how it was worked → with what → where the player stands → the card.
  const slides: SeasonStorySlide[] = [{ kind: "open" }]

  if (busy) {
    slides.push({
      kind: "volume",
      contributions: season.contributions,
      activeWeeks: season.activeWeeks,
      weeks: season.weeks,
      peak: season.peakWeek
    })
  }

  const activeMonths = season.monthly.filter((count) => count > 0).length
  if (busy && season.bestMonth !== null && activeMonths >= MIN_ACTIVE_MONTHS) {
    slides.push({ kind: "month", monthly: season.monthly, best: season.bestMonth })
  }

  const peakDay = Math.max(...season.weekdays)
  const averageDay = season.weekdays.reduce((sum, count) => sum + count, 0) / 7
  if (busy && season.activeDays >= MIN_ACTIVE_DAYS && peakDay >= averageDay * WEEKDAY_PEAK_RATIO) {
    slides.push({
      kind: "weekday",
      weekdays: season.weekdays,
      best: season.weekdays.indexOf(peakDay)
    })
  }

  if (season.longestStreak >= MIN_STREAK && season.activeDays >= MIN_ACTIVE_DAYS) {
    slides.push({
      kind: "rhythm",
      streak: season.longestStreak,
      span: season.streakSpan,
      peakDay: season.peakDay,
      daily: season.daily,
      year: season.year,
      activeDays: season.activeDays,
      daysCounted: season.daysCounted
    })
  }

  const years = career.slice(-CAREER_CHART_YEARS)
  if (years.length >= 2 && busy) {
    const change = seasonGrowth(season)
    const record = careerRecord(career, season.year)
    slides.push({
      kind: "career",
      years,
      // An unfinished year against a whole one only ever looks short, so a fall shows once it closes.
      growth: change !== null && (final || change > 0) ? change : null,
      record: record?.beaten ?? false,
      nth: season.year - firstYear(career, season.year) + 1
    })
  }

  const languages = storyLanguages(player.positionBreakdown.languages, report.card.position)
  if (languages.length > 0) slides.push({ kind: "languages", languages })

  if (readsAsAchievement(fieldRank)) {
    slides.push({
      kind: "place",
      ...fieldRank,
      language:
        languageRank && readsAsAchievement(languageRank)
          ? { name: languageRank.language, rank: languageRank.rank }
          : null
    })
  }

  if (rival) slides.push({ kind: "rival", rival, local: rivalLocal })

  slides.push({
    kind: "finale",
    facts: summaryFacts(slides, report.repos)
  })
  return slides
}

/**
 * Room the summary keeps around the card: the top bar, the summary's lines and the buttons in
 * the live story (no title there), the title, the address and the logo instead of the buttons in a still copy.
 */
export const STORY_FINALE_CHROME = 500
export const STORY_STILL_FINALE_CHROME = 630
/** On a landscape frame the card has the right half to itself, less the top bars and the padding. */
export const STORY_WIDE_FINALE_CHROME = 250
export const STORY_WIDE_CARD_SHARE = 0.5
/** Side padding of a screen; the card never gets wider than the frame minus it. */
const STORY_SIDE_PADDING = 48
/** Below this the card's text gets too small to read; the finale's buttons give way first. */
const MIN_CARD_SCALE = 0.5
const MAX_CARD_SCALE = 1.2

/** The card's scale in a story frame of this size, keeping `chrome` pixels of height for the rest. */
export function storyCardScale(frame: { width: number; height: number }, chrome: number): number {
  if (!frame.height) return MIN_CARD_SCALE
  const scale = Math.min(
    MAX_CARD_SCALE,
    (frame.height - chrome) / PLAYER_CARD_SIZE.height,
    (frame.width - STORY_SIDE_PADDING) / PLAYER_CARD_SIZE.width
  )
  return Math.max(MIN_CARD_SCALE, scale)
}

/** Shades of the daily calendar past "none": a quiet active day is 1, the busiest days are 4. */
const DAILY_LEVELS = 4

/**
 * A shade per day for the daily calendar: 0 for a day without contributions, then 1 to 4 by where the day
 * falls among the year's active days, so one huge day doesn't wash every other day out.
 */
export function dailyLevels(daily: readonly number[]): number[] {
  const active = daily.filter((count) => count > 0).sort((a, b) => a - b)
  if (active.length === 0) return daily.map(() => 0)
  const cuts = Array.from(
    { length: DAILY_LEVELS - 1 },
    (_, index) => active[Math.floor(((index + 1) * active.length) / DAILY_LEVELS)] ?? 0
  )
  return daily.map((count) => (count === 0 ? 0 : 1 + cuts.filter((cut) => count > cut).length))
}

/** Where a day of the year sits in a Monday-first calendar: its week column and weekday row, from 0. */
export function dailyCell(dayOfYear: number, year: number): { column: number; row: number } {
  // getUTCDay counts from Sunday; the calendar's rows start on Monday.
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
  const slot = offset + dayOfYear
  return { column: Math.floor(slot / 7), row: slot % 7 }
}

/** Months in each band of the daily calendar: three bands of four months fill a landscape screen. */
const CALENDAR_BAND_MONTHS = 4

/** One band of the daily calendar: a run of whole months, laid out in its own week columns. */
export type CalendarBand = {
  /** Day of the year the band starts on, from 0. */
  firstDay: number
  /** Day of the year after the band's last day. */
  endDay: number
  /** The year-wide week column of the band's first day; a day's column in the band is counted from it. */
  firstColumn: number
  columns: number
  /** Each month in the band and the band column its first day falls in, for the labels above. */
  months: { month: number; column: number }[]
}

const dayOfYear = (year: number, month: number) =>
  Math.round((Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / 86_400_000)

/**
 * The year split into bands of whole months, stacked rather than strung out in one 53-week row, so the
 * squares stay large on a landscape screen. A week that crosses two bands shows up in both, each half
 * holding only its own days.
 */
export function calendarBands(year: number): CalendarBand[] {
  return Array.from({ length: 12 / CALENDAR_BAND_MONTHS }, (_, band) => {
    const firstMonth = band * CALENDAR_BAND_MONTHS
    const firstDay = dayOfYear(year, firstMonth)
    const endDay = dayOfYear(year, firstMonth + CALENDAR_BAND_MONTHS)
    const firstColumn = dailyCell(firstDay, year).column
    return {
      firstDay,
      endDay,
      firstColumn,
      columns: dailyCell(endDay - 1, year).column - firstColumn + 1,
      months: Array.from({ length: CALENDAR_BAND_MONTHS }, (_unused, offset) => ({
        month: firstMonth + offset,
        column: dailyCell(dayOfYear(year, firstMonth + offset), year).column - firstColumn
      }))
    }
  })
}
