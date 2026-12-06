import { RARITY_THRESHOLDS } from "@/features/scout/constants/scoring.constants"
import { RATING_FLOOR } from "@/features/scout/helpers/shown-rarity-range"
import type { Rarity } from "@/features/scout/types/player.types"

/**
 * A rarity's rating range as cards really show it: "90+", "75–89", "30–64". The lowest tier starts at the
 * display curve's floor rather than the threshold's 0, since no card shows less.
 */
export function rarityRange(rarity: Rarity): string {
  const index = RARITY_THRESHOLDS.findIndex((threshold) => threshold.rarity === rarity)
  const min = Math.max(RARITY_THRESHOLDS[index]?.min ?? 0, RATING_FLOOR)
  const above = RARITY_THRESHOLDS[index - 1]
  return above ? `${min}–${above.min - 1}` : `${min}+`
}
