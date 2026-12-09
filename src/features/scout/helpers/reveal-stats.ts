import type { StatKey } from "@/features/scout/types/player.types"

/**
 * The stats as they stand part-way through a card's reveal: each one at the same share of its value as the
 * score has counted to, so the six numbers and the radar climb with the score instead of giving it away.
 */
export function revealStats<T extends { value: number }>(
  stats: Record<StatKey, T>,
  shownOvr: number,
  ovr: number
): Record<StatKey, T> {
  const progress = ovr <= 0 ? 1 : Math.min(1, Math.max(0, shownOvr / ovr))
  const scale = (stat: T): T => ({ ...stat, value: Math.round(stat.value * progress) })
  return {
    act: scale(stats.act),
    imp: scale(stats.imp),
    com: scale(stats.com),
    rep: scale(stats.rep),
    con: scale(stats.con),
    exp: scale(stats.exp)
  }
}
