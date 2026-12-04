import { createElement } from "react"
import type { ReactNode } from "react"

import {
  CalendarDays,
  Flame,
  Leaf,
  Medal,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  TrendingUp,
  Trophy
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { LANGUAGE_ICONS } from "@/features/scout/constants/language-icons.constants"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"

/** Winter, spring, summer, autumn: the busiest month's season, as on the screen's colour. */
const SEASON_ICONS: readonly LucideIcon[] = [Snowflake, Sprout, Sun, Leaf]

const seasonOf = (month: number) => Math.floor(((month + 1) % 12) / 3)

function badgeIcon(slide: Slide): LucideIcon | null {
  switch (slide.kind) {
    case "open":
      return Sparkles
    case "month":
      return SEASON_ICONS[seasonOf(slide.best)] ?? CalendarDays
    case "weekday":
      return CalendarDays
    case "rhythm":
      return Flame
    case "career":
      return slide.record ? Trophy : TrendingUp
    case "place":
      return Medal
    case "rival":
      return Swords
    case "volume":
    case "languages":
    case "finale":
      return null
  }
}

function badgeMark(slide: Slide): ReactNode {
  const icon = badgeIcon(slide)
  if (!icon) return <CalendarMark />
  return createElement(icon, { className: "size-[55%]", strokeWidth: 2.4 })
}

/** A tiny contribution calendar, four squares in the calendar's shades, for the year's count. */
function CalendarMark() {
  return (
    <span className="grid size-[55%] grid-cols-2 gap-[12%]">
      {[0.35, 1, 0.6, 0.85].map((opacity) => (
        <span key={opacity} style={{ opacity }} className="rounded-[2px] bg-current" />
      ))}
    </span>
  )
}

/**
 * The small things around a screen's fact: a tilted badge in the corner that names what the screen is
 * about (a flame for the streak, the season of the busiest month), and on the languages screen the main
 * language's logo, large and faint. Decoration only; it arrives with the fact and never holds it back.
 */
export function SeasonStoryDecor({ slide, wide }: { slide: Slide; wide: boolean }) {
  if (slide.kind === "finale") return null
  const topLanguage = slide.kind === "languages" ? slide.languages[0]?.name : undefined
  const watermark = topLanguage ? LANGUAGE_ICONS[topLanguage] : undefined

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {watermark ? (
        <img
          src={`/icons/languages/${watermark}.svg`}
          alt=""
          loading="eager"
          className="season-story-watermark absolute -right-[8cqw] -bottom-[6cqh] size-[58cqw] object-contain"
        />
      ) : null}
      {slide.kind === "languages" ? null : (
        <span
          className={cn(
            "season-story-badge absolute grid size-[min(3.5rem,14cqw)] place-items-center rounded-xl",
            // A landscape screen draws its picture on the right, so the badge takes the free corner by the words.
            wide ? "bottom-6 left-6 size-[min(3.5rem,8cqh)]" : "top-5 right-5"
          )}
        >
          {badgeMark(slide)}
        </span>
      )}
    </div>
  )
}
