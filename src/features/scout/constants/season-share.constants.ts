import type { Rarity } from "@/features/scout/types/player.types"

/** The season share image's size in CSS pixels, a 9:16 story; downloads are drawn at twice this. */
export const SEASON_SHARE_SIZE = { width: 540, height: 960 } as const

/** The background's tint, taken from the card's rarity so every image matches its card. */
export const SEASON_SHARE_TIER: Record<Rarity, string> = {
  gold: "#e9bf55",
  silver: "#c9d1da",
  bronze: "#d08a55",
  icon: "#d9c27a"
}

/** The one accent colour: the headline's emphasis, the badge and the link. */
export const SEASON_SHARE_ACCENT = "#4ade80"
