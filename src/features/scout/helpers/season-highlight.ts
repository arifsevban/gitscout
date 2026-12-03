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
  const field = all.filter((other) => other.position === player.position)
  const country = playerCountry(player)
  const local = country ? field.filter((other) => playerCountry(other) === country) : []
  const inCountry = country !== undefined && local.length >= MIN_FIELD_POOL
  const pool = inCountry ? local : field
  return {
    position: player.position,
    rank: pool.filter((other) => other.ovr > player.ovr).length + 1,
    total: Math.max(pool.length, 1),
    country: inCountry ? country : null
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

/** The closest card for the recap's rival screen, and whether it was picked from the player's country. */
export type SeasonRival = { player: ListPlayer; local: boolean }

/**
 * The developer in the same field with the closest overall score. A Turkish page for a player in Türkiye
 * picks among Turkish players, so the rival is someone nearby; every other page picks among everyone. A
 * country with nobody in the field falls back to everyone.
 */
export function seasonRival(
  player: ListPlayer,
  all: readonly ListPlayer[],
  locale: "en" | "tr"
): SeasonRival | null {
  if (locale === "tr" && playerCountry(player) === "TR") {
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
