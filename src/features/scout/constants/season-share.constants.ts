import type { Rarity } from "@/features/scout/types/player.types"

/** The season share image's sizes in CSS pixels; downloads are drawn at twice this. */
export const SEASON_SHARE_SIZES = {
  story: { width: 540, height: 960 },
  square: { width: 540, height: 540 },
  wide: { width: 1200, height: 630 }
} as const

export type SeasonShareFormat = keyof typeof SEASON_SHARE_SIZES

/** The background's tint, taken from the card's rarity so every image matches its card. */
export const SEASON_SHARE_TIER: Record<Rarity, string> = {
  gold: "#e9bf55",
  silver: "#c9d1da",
  bronze: "#d08a55",
  icon: "#d9c27a"
}

/** The one accent colour: the headline's emphasis, the badge and the link. */
export const SEASON_SHARE_ACCENT = "#4ade80"
