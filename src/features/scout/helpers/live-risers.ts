import type { ListPlayer, RiserEntry } from "@/features/scout/types/player.types"

/**
 * Cards whose rating rose since the newest snapshot, biggest gain first, like the weekly list. Verified owners'
 * cards refresh daily, so theirs show here days before the next snapshot. A card added since has no rating to
 * compare and is left out.
 */
export function liveRisers(
  players: readonly ListPlayer[],
  ratings: Readonly<Record<string, number>>
): RiserEntry[] {
  return players
    .flatMap((player) => {
      const before = ratings[player.login.toLowerCase()]
      return before !== undefined && player.ovr > before
        ? [{ player, before, after: player.ovr }]
        : []
    })
    .sort(
      (a, b) =>
        b.after - b.before - (a.after - a.before) ||
        b.after - a.after ||
        a.player.login.localeCompare(b.player.login)
    )
}
