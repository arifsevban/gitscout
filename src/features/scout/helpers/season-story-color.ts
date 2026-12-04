import {
  LANGUAGE_COLOR_FALLBACK,
  LANGUAGE_COLORS
} from "@/features/scout/constants/language-colors.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { SEASON_SHARE_TIER } from "@/features/scout/constants/season-share.constants"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import type { SeasonReport } from "@/features/scout/types/season.types"

/** GitHub's own contribution green, the colour everyone knows the calendar by. */
const CONTRIBUTION_GREEN = "#39d353"
/** The busiest month's season: winter, spring, summer, autumn. */
const SEASON_COLORS = ["#7dd3fc", "#86efac", "#fb923c", "#d9622b"] as const
const WEEKDAY_COLOR = "#818cf8"
const WEEKEND_COLOR = "#c084fc"
const STREAK_COLOR = "#f97316"
const RECORD_COLOR = "#facc15"
const CAREER_COLOR = "#60a5fa"
/** A colour this dark (relative luminance) disappears into the black frame, so its glow is lifted. */
const DARK_LUMINANCE = 0.04
/** Over a colour this light, type reads best dark. */
const LIGHT_LUMINANCE = 0.3
/** What a too-dark colour is lifted to: a cool graphite that still reads as "dark". */
const LIFTED_DARK = "#6b7280"

/**
 * The main colour of a country's flag, for the place screen. Only the countries with the most players are
 * listed; any other one falls back to the card's colour.
 */
const FLAG_COLORS: Partial<Record<CountryCode, string>> = {
  TR: "#e30a17",
  US: "#3c3b6e",
  GB: "#012169",
  DE: "#ffce00",
  FR: "#0055a4",
  IT: "#009246",
  ES: "#c60b1e",
  NL: "#ff6c00",
  BR: "#009c3b",
  IN: "#ff9933",
  CN: "#de2910",
  JP: "#bc002d",
  KR: "#0047a0",
  RU: "#0039a6",
  UA: "#ffd500",
  PL: "#dc143c",
  CA: "#d80621",
  AU: "#00843d",
  SE: "#006aa7",
  CH: "#da291c",
  PT: "#006600",
  AZ: "#00b5e2",
  IR: "#239f40",
  PK: "#01411c",
  ID: "#ce1126"
}

/** A screen's colour and whether type set on it, when it fills the screen, reads best dark or light. */
export type StoryScreenColor = {
  color: string
  /** The second half of a split screen. */
  second?: string
  ink: "dark" | "light"
}

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const c = ((value >> shift) & 0xff) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0)
}

const lifted = (hex: string) => (luminance(hex) < DARK_LUMINANCE ? LIFTED_DARK : hex)

const seasonOf = (month: number) => Math.floor(((month + 1) % 12) / 3)

/**
 * Each screen's colour, taken from what the screen is about rather than a fixed palette: the calendar's
 * green for the year's count, the busiest month's season, the main language's own colour, the flag of the
 * country the place is counted in. Screens about the card itself keep the card's rarity colour.
 */
export function storyScreenColor(slide: SeasonStorySlide, report: SeasonReport): StoryScreenColor {
  const tier = SEASON_SHARE_TIER[report.card.rarity]
  const pick = (): Omit<StoryScreenColor, "ink"> => {
    switch (slide.kind) {
      case "volume":
        return { color: CONTRIBUTION_GREEN }
      case "month":
        return { color: SEASON_COLORS[seasonOf(slide.best)] ?? tier }
      case "weekday":
        // The week starts on Monday: 5 and 6 are the weekend.
        return { color: slide.best >= 5 ? WEEKEND_COLOR : WEEKDAY_COLOR }
      case "rhythm":
        return { color: STREAK_COLOR }
      case "career":
        return { color: slide.record ? RECORD_COLOR : CAREER_COLOR }
      case "languages": {
        const [top] = slide.languages
        return { color: lifted((top && LANGUAGE_COLORS[top.name]) ?? LANGUAGE_COLOR_FALLBACK) }
      }
      case "place":
        return { color: (slide.country && FLAG_COLORS[slide.country]) ?? tier }
      case "rival": {
        // Two cards of the same rarity share a colour; the frame then darkens the second half instead.
        const rival = SEASON_SHARE_TIER[slide.rival.rarity]
        return rival === tier ? { color: tier } : { color: tier, second: rival }
      }
      case "open":
      case "finale":
        return { color: tier }
    }
  }
  const picked = pick()
  return { ...picked, ink: luminance(picked.color) >= LIGHT_LUMINANCE ? "dark" : "light" }
}
