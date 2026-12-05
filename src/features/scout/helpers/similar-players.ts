import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { creatorCardFor } from "@/features/scout/helpers/creator-card"
import { playerCountry } from "@/features/scout/helpers/player-country"
import type { ListPlayer } from "@/features/scout/types/player.types"

/** How many similar developers a profile shows. */
const SIMILAR_LIMIT = 4

/**
 * Developers in the same position whose overall score is closest to `player`'s, nearest first. Ties keep
 * the leaderboard order (higher OVR first), so the result is stable between requests.
 */
export function similarPlayers(
  player: { login: string; position: ListPlayer["position"]; ovrExact: number },
  players: readonly ListPlayer[],
  limit: number = SIMILAR_LIMIT
): ListPlayer[] {
  const self = player.login.toLowerCase()
  return players
    .map((candidate, index) => ({ candidate, index }))
    .filter(
      ({ candidate }) =>
        candidate.position === player.position && candidate.login.toLowerCase() !== self
    )
    .sort(
      (a, b) =>
        Math.abs(a.candidate.ovrExact - player.ovrExact) -
          Math.abs(b.candidate.ovrExact - player.ovrExact) || a.index - b.index
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate)
}

/**
 * Like {@link similarPlayers}, but players from `country` come first; when the country has fewer than
 * `limit` in the position, the closest of everyone else fill the rest.
 */
export function similarPlayersFrom(
  player: Parameters<typeof similarPlayers>[0],
  players: readonly ListPlayer[],
  country: CountryCode,
  limit: number = SIMILAR_LIMIT
): ListPlayer[] {
  const local = similarPlayers(
    player,
    players.filter((other) => playerCountry(other) === country),
    limit
  )
  if (local.length === limit) return local
  const picked = new Set(local.map((other) => other.login.toLowerCase()))
  const rest = similarPlayers(player, players, limit + local.length).filter(
    (other) => !picked.has(other.login.toLowerCase())
  )
  return [...local, ...rest].slice(0, limit)
}

/**
 * Hall of Fame creators closest in overall score to `player`, nearest first, whatever their position: the
 * duel picker pits a creator against other creators. Empty when `player` is not a creator.
 */
export function similarCreators(
  player: { login: string; ovrExact: number },
  players: readonly ListPlayer[],
  limit: number = SIMILAR_LIMIT
): ListPlayer[] {
  const self = player.login.toLowerCase()
  if (creatorCardFor(self) === undefined) return []
  return players
    .map((candidate, index) => ({ candidate, index }))
    .filter(
      ({ candidate }) =>
        candidate.login.toLowerCase() !== self && creatorCardFor(candidate.login) !== undefined
    )
    .sort(
      (a, b) =>
        Math.abs(a.candidate.ovrExact - player.ovrExact) -
          Math.abs(b.candidate.ovrExact - player.ovrExact) || a.index - b.index
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate)
}
