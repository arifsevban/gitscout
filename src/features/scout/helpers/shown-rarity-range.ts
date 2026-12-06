import { DISPLAY_CURVE, RARITY_THRESHOLDS } from "@/features/scout/constants/scoring.constants"
import type { Rarity } from "@/features/scout/types/player.types"

/** The lowest rating a card can show: the display curve never goes below its first point. */
export const RATING_FLOOR = DISPLAY_CURVE[0]?.[1] ?? 0

/** The highest rating a card can show: the display curve's last point. */
export const RATING_CEILING = DISPLAY_CURVE[DISPLAY_CURVE.length - 1]?.[1] ?? 100

/**
 * Rating range of a rarity as cards really show it. Unlike `rarityRange`, the lowest tier starts at the
 * curve's floor instead of the threshold's 0, so the About page doesn't promise ratings nobody gets.
 */
export function shownRarityRange(rarity: Rarity): string {
  const index = RARITY_THRESHOLDS.findIndex((threshold) => threshold.rarity === rarity)
  const min = Math.max(RARITY_THRESHOLDS[index]?.min ?? 0, RATING_FLOOR)
  const above = RARITY_THRESHOLDS[index - 1]
  return above ? `${min}–${above.min - 1}` : `${min}+`
}
