import { LANGUAGE_PAGE_MIN } from "@/features/scout/constants/language.constants"
import type { Language } from "@/features/scout/constants/language.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { playerLanguages, rankedLanguages } from "@/features/scout/helpers/player-language"
import type { Season } from "@/features/scout/helpers/season"
import type { ListPlayer } from "@/features/scout/types/player.types"

type YearTotal = { year: number; total: number }

/** Below this many contributions a "record" or a raw count reads as a boast about very little. */
const MIN_BOAST = 50
/** A record year needs some weight too: going from 3 to 5 contributions isn't a best year. */
const MIN_RECORD = 100
const LONG_STREAK = 60
const MANY_DAYS = 200
const MOST_WEEKS = 0.8
const BIG_WEEK = 100

/**
 * The one sentence the share image leads with: the strongest true and positive thing about the season.
 * A drop is never the headline; every player falls through to something worth sharing.
 */
export type SeasonHeadline =
  | { kind: "years"; years: number }
  | { kind: "first" }
  | { kind: "best" }
  | { kind: "bigger" }
  | { kind: "streak"; days: number }
  | { kind: "every-week" }
  | { kind: "active-days"; days: number }
  | { kind: "weeks"; weeks: number; total: number }
  | { kind: "peak-week"; count: number }
  | { kind: "contributions"; count: number }

export function seasonHeadline(season: Season, career: readonly YearTotal[]): SeasonHeadline {
  const now = season.contributions
  const earlier = career.filter((entry) => entry.year < season.year && entry.total > 0)
  const firstYear = Math.min(season.year, ...earlier.map((entry) => entry.year))
  const years = season.year - firstYear + 1
  const record = Math.max(0, ...earlier.map((entry) => entry.total))
  const weeks = season.weeks.length
  const peak = season.peakWeek?.count ?? 0

  if (now < MIN_BOAST) return { kind: "years", years }
  if (earlier.length === 0) return { kind: "first" }
  if (now > record && now >= MIN_RECORD) return { kind: "best" }
  if (season.previous !== null && now > season.previous) return { kind: "bigger" }
  if (season.longestStreak >= LONG_STREAK) return { kind: "streak", days: season.longestStreak }
  if (weeks > 0 && season.activeWeeks === weeks) return { kind: "every-week" }
  if (season.activeDays >= MANY_DAYS) return { kind: "active-days", days: season.activeDays }
  if (weeks > 0 && season.activeWeeks / weeks >= MOST_WEEKS) {
    return { kind: "weeks", weeks: season.activeWeeks, total: weeks }
  }
  if (peak >= BIG_WEEK) return { kind: "peak-week", count: peak }
  return { kind: "contributions", count: now }
}

/** The card's place by rating among every stored card, and inside its own country when it has one. */
export type SeasonRanking = {
  overall: number
  total: number
  country: { code: CountryCode; rank: number; total: number } | null
}

/** Ties share a place: the rank is one more than the number of cards rated strictly higher. */
export function seasonRanking(player: ListPlayer, all: readonly ListPlayer[]): SeasonRanking {
  const country = playerCountry(player)
  const local = country ? all.filter((other) => playerCountry(other) === country) : []
  const above = (pool: readonly ListPlayer[]) =>
    pool.filter((other) => other.ovr > player.ovr).length + 1
  return {
    overall: above(all),
    total: Math.max(all.length, 1),
    country: country
      ? { code: country, rank: above(local), total: Math.max(local.length, 1) }
      : null
  }
}

/** The card's place by rating among the developers of its main language, as on that language's page. */
export type SeasonLanguageRank = { language: Language; rank: number; total: number }

/**
 * Null without a main language that has its own page, or when that language has too few developers for a
 * place to mean something. Ties share a place.
 */
export function seasonLanguageRank(
  player: ListPlayer,
  all: readonly ListPlayer[]
): SeasonLanguageRank | null {
  const language = rankedLanguages(player)[0]
  if (!language) return null
  const group = all.filter((other) => playerLanguages(other).includes(language))
  if (group.length < LANGUAGE_PAGE_MIN) return null
  return {
    language,
    rank: group.filter((other) => other.ovr > player.ovr).length + 1,
    total: group.length
  }
}

/** A place shown as "#12" reads as an achievement up to here; beyond it a percentage reads better. */
const RANK_AS_PLACE = 100
const COUNTRY_RANK_AS_PLACE = 50
/** A country with fewer cards than this makes "#1 in X" meaningless. */
const MIN_COUNTRY_POOL = 25
/** Above this share the badge brags about nothing, so it's left out. */
const MAX_TOP_PERCENT = 25

export type SeasonBrag =
  | { kind: "place"; rank: number; country: CountryCode | null }
  | { kind: "top"; percent: number; country: CountryCode | null }

/** The most flattering true place for the badge, or null when no place is worth showing off. */
export function seasonBrag(ranking: SeasonRanking): SeasonBrag | null {
  const local =
    ranking.country && ranking.country.total >= MIN_COUNTRY_POOL ? ranking.country : null
  if (ranking.overall <= RANK_AS_PLACE) {
    return { kind: "place", rank: ranking.overall, country: null }
  }
  if (local && local.rank <= COUNTRY_RANK_AS_PLACE) {
    return { kind: "place", rank: local.rank, country: local.code }
  }
  const globalPercent = Math.ceil((ranking.overall / ranking.total) * 100)
  const localPercent = local ? Math.ceil((local.rank / local.total) * 100) : Infinity
  const percent = Math.min(globalPercent, localPercent)
  if (percent > MAX_TOP_PERCENT) return null
  return { kind: "top", percent, country: percent === localPercent && local ? local.code : null }
}
