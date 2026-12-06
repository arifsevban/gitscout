import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { cleanMix, languageFit, shapeMatch } from "@/features/scout/helpers/season-mentors"
import type { LanguageMix } from "@/features/scout/helpers/season-mentors"
import type { ListPlayer } from "@/features/scout/types/player.types"

/** One similar developer on a profile, and how alike they are. */
export type SimilarMatch = {
  player: ListPlayer
  /** Languages both write, the most shared first; at most three. */
  shared: string[]
  /** How alike, 0 to 1; null when the profile has no language data to compare. */
  match: number | null
}

const SIMILAR_LIMIT = 4
const MAX_CHIPS = 3
/** Score windows around the player's rating, widened until enough people fall inside. */
const WINDOWS = [3, 5, 8, 12] as const
/** How many candidates the match picks from, at least. */
const POOL_TARGET = 8
/** Ratings this far apart count as not close at all. */
const CLOSE_SPAN = 10
/** The recap's weights, with closeness in place of reach: people to duel are level, not ahead. */
const WEIGHTS = { languages: 0.6, closeness: 0.25, shape: 0.15 }

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/**
 * Same-position developers near `player`'s rating, the most alike first: those within a few points (more
 * when too few are that close) ranked on the recap's language overlap and stat shape plus how close the
 * rating is. Without language data for `player` they are simply the closest in rating, with no match.
 */
export function similarMatches(
  player: ListPlayer,
  players: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>,
  limit: number = SIMILAR_LIMIT
): SimilarMatch[] {
  const self = player.login.toLowerCase()
  const nearest = players
    .map((candidate, index) => ({
      candidate,
      index,
      apart: Math.abs(candidate.ovrExact - player.ovrExact)
    }))
    .filter(
      ({ candidate }) =>
        candidate.position === player.position && candidate.login.toLowerCase() !== self
    )
    .sort((a, b) => a.apart - b.apart || a.index - b.index)

  const mine = cleanMix(mixes[player.login] ?? [], player.position)
  if (mine.size === 0) {
    return nearest
      .slice(0, limit)
      .map(({ candidate }) => ({ player: candidate, shared: [], match: null }))
  }

  const window = WINDOWS.find(
    (span) => nearest.filter(({ apart }) => apart <= span).length >= POOL_TARGET
  )
  const inWindow = nearest.filter(({ apart }) => apart <= (window ?? WINDOWS.at(-1) ?? 0))
  const pool = inWindow.length >= limit ? inWindow : nearest.slice(0, limit)

  return pool
    .map(({ candidate, index, apart }) => {
      const theirs = cleanMix(mixes[candidate.login] ?? [], candidate.position)
      const fit = theirs.size > 0 ? languageFit(mine, theirs) : null
      const score =
        WEIGHTS.languages * (fit?.overlap ?? 0) +
        WEIGHTS.closeness * (1 - clamp01(apart / CLOSE_SPAN)) +
        WEIGHTS.shape * shapeMatch(player, candidate)
      return { candidate, index, score, shared: fit?.shared.slice(0, MAX_CHIPS) ?? [] }
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ candidate, score, shared }) => ({
      player: candidate,
      shared,
      match: Math.round(clamp01(score) * 100) / 100
    }))
}

/**
 * Like {@link similarMatches}, but developers from `country` first; when it has fewer than `limit` in the
 * position, the best of everyone else fill the rest.
 */
export function similarMatchesFrom(
  player: ListPlayer,
  players: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>,
  country: CountryCode,
  limit: number = SIMILAR_LIMIT
): SimilarMatch[] {
  const local = similarMatches(
    player,
    players.filter((other) => playerCountry(other) === country),
    mixes,
    limit
  )
  if (local.length === limit) return local
  const picked = new Set(local.map(({ player: other }) => other.login.toLowerCase()))
  const rest = similarMatches(player, players, mixes, limit + local.length).filter(
    ({ player: other }) => !picked.has(other.login.toLowerCase())
  )
  return [...local, ...rest].slice(0, limit)
}
