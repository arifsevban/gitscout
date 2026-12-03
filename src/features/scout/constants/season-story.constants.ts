import type { SeasonStoryKind } from "@/features/scout/helpers/season-story"

export type SeasonStoryTone = "top" | "bottom" | "center" | "fill" | "full"

/**
 * Where the rarity glow sits on each screen, so consecutive screens don't look alike; "fill" paints the
 * whole screen in the rarity colour with dark type, for the two big numbers.
 */
export const SEASON_STORY_TONE: Record<SeasonStoryKind, SeasonStoryTone> = {
  open: "top",
  volume: "fill",
  month: "bottom",
  weekday: "center",
  rhythm: "top",
  career: "bottom",
  languages: "center",
  place: "fill",
  languageRank: "top",
  rival: "bottom",
  finale: "full"
}
