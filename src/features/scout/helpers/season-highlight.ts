import { LANGUAGE_PAGE_MIN } from "@/features/scout/constants/language.constants"
import type { Language } from "@/features/scout/constants/language.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { playerLanguages, rankedLanguages } from "@/features/scout/helpers/player-language"
import { similarPlayers } from "@/features/scout/helpers/similar-players"
import type { ListPlayer, Position } from "@/features/scout/types/player.types"

/** A country with fewer developers in the field than this makes a local place meaningless. */
const MIN_FIELD_POOL = 25

/** The card's place by rating among the developers of its own field (Frontend, Backend…). */
export type SeasonFieldRank = {
  position: Position
  rank: number
  total: number
  /** The country the place is counted in; null when it is counted among everyone in the field. */
  country: CountryCode | null
}

/**
 * The place in the player's field, in their country first and among everyone when the country has too few
 * developers in that field. Ties share a place: one more than the number of cards rated strictly higher.
 */
export function seasonFieldRank(player: ListPlayer, all: readonly ListPlayer[]): SeasonFieldRank {
  // The player counts once, whether or not the cached list has them yet.
  const self = player.login.toLowerCase()
  const field = all.filter(
    (other) => other.position === player.position && other.login.toLowerCase() !== self
  )
  const country = playerCountry(player)
  const local = country ? field.filter((other) => playerCountry(other) === country) : []
  const inCountry = country !== undefined && local.length + 1 >= MIN_FIELD_POOL
  const pool = inCountry ? local : field
  return {
    position: player.position,
    rank: pool.filter((other) => other.ovr > player.ovr).length + 1,
    total: pool.length + 1,
    country: inCountry ? country : null
  }
}

/** The card's place by rating among the developers of its main language, as on that language's page. */
export type SeasonLanguageRank = {
  language: Language
  rank: number
  total: number
  /** The country the place is counted in; null when it is counted among everyone. */
  country: CountryCode | null
}

/**
 * Counted in the same country as the field place above it, so the two lines on one screen never mix a
 * local and a worldwide place; among everyone when the field place is, or when the country has too few of
 * the language's developers. Null without a main language that has its own page, or when that language has
 * too few developers for a place to mean something. Ties share a place.
 */
export function seasonLanguageRank(
  player: ListPlayer,
  all: readonly ListPlayer[],
  fieldCountry: CountryCode | null
): SeasonLanguageRank | null {
  const language = rankedLanguages(player)[0]
  if (!language) return null
  // The player counts once, whether or not the cached list has them yet.
  const self = player.login.toLowerCase()
  const others = all.filter(
    (other) => other.login.toLowerCase() !== self && playerLanguages(other).includes(language)
  )
  const local = fieldCountry ? others.filter((other) => playerCountry(other) === fieldCountry) : []
  const inCountry = fieldCountry !== null && local.length + 1 >= LANGUAGE_PAGE_MIN
  const pool = inCountry ? local : others
  const total = pool.length + 1
  if (total < LANGUAGE_PAGE_MIN) return null
  return {
    language,
    rank: pool.filter((other) => other.ovr > player.ovr).length + 1,
    total,
    country: inCountry ? fieldCountry : null
  }
}

/** The closest card for the recap's rival screen, and whether it was picked from the player's country. */
export type SeasonRival = { player: ListPlayer; local: boolean }

/**
 * The developer in the same field with the closest overall score. A Turkish page always picks among
 * players in Türkiye, whatever the player's own country, so its readers see someone nearby; an English page
 * picks among everyone. When Türkiye has nobody else in the field, the pick falls back to everyone.
 */
export function seasonRival(
  player: ListPlayer,
  all: readonly ListPlayer[],
  locale: "en" | "tr"
): SeasonRival | null {
  if (locale === "tr") {
    const local = similarPlayers(
      player,
      all.filter((other) => playerCountry(other) === "TR"),
      1
    )[0]
    if (local) return { player: local, local: true }
  }
  const global = similarPlayers(player, all, 1)[0]
  return global ? { player: global, local: false } : null
}
