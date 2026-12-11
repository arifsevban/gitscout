import { RARITY_THRESHOLDS } from "@/features/scout/constants/scoring.constants"
import type { Rarity } from "@/features/scout/types/player.types"

export type NextRarity = {
  rarity: Rarity
  /** The score the next tier starts at. */
  min: number
  /** Points left to reach it. */
  left: number
}

/** Only worth showing this close to the next tier: scores move slowly, a far goal would look stuck. */
const NEAR_POINTS = 3

/**
 * The next tier when the score is within reach of it; `null` further away or at the top. `always` drops the
 * distance limit: the owner keeps the goal in view, a visitor only sees it once it's close.
 */
export function nextRarity(ovr: number, { always = false } = {}): NextRarity | null {
  const next = RARITY_THRESHOLDS.filter((threshold) => threshold.min > ovr).sort(
    (a, b) => a.min - b.min
  )[0]
  if (!next) return null
  const left = next.min - ovr
  return always || left <= NEAR_POINTS ? { rarity: next.rarity, min: next.min, left } : null
}

/** Where the tier the score is in begins: the start of the far goal's bar. */
export function rarityFloor(ovr: number): number {
  return Math.max(
    0,
    ...RARITY_THRESHOLDS.filter((threshold) => threshold.min <= ovr).map((t) => t.min)
  )
}
