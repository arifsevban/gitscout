import type { SeasonStoryKind } from "@/features/scout/helpers/season-story"

export type SeasonStoryTone = "top" | "bottom" | "center" | "fill" | "split" | "full"

/**
 * Where the screen's colour sits on each screen, so consecutive screens don't look alike; "fill" paints the
 * whole screen in it, for the two big numbers, and "split" halves the screen between two colours.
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
  rival: "split",
  finale: "full"
}

/**
 * Each screen's name in the address (`?s=languages`), short and in English whatever the page's language, so
 * a link opens on that screen and the address says where the viewer is.
 */
export const SEASON_STORY_SCREEN_IDS = {
  open: "intro",
  volume: "contributions",
  month: "month",
  weekday: "day",
  rhythm: "streak",
  career: "career",
  languages: "languages",
  place: "rank",
  rival: "rival",
  finale: "summary"
} as const satisfies Record<SeasonStoryKind, string>

export type SeasonStoryScreenId = (typeof SEASON_STORY_SCREEN_IDS)[SeasonStoryKind]

export const SEASON_STORY_SCREEN_ID_LIST = Object.values(SEASON_STORY_SCREEN_IDS)
