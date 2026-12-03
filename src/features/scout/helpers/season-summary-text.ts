import { number } from "@/features/scout/helpers/player-text"
import type { SummaryFact } from "@/features/scout/helpers/season-story"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** A month's full name in the page's language, January being 0. */
export const monthName = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month, 1))
  )

/** A weekday's name, Monday first (0); 5 January 2026 was a Monday. */
export const weekdayName = (day: number, width: "long" | "short") =>
  new Intl.DateTimeFormat(getLocale(), { weekday: width, timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 0, 5 + day))
  )

export const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase(getLocale()) + text.slice(1)

/** The label over one line of the recap's summary: the story's last screen and its link preview. */
export function summaryLabel(fact: SummaryFact): string {
  switch (fact.kind) {
    case "contributions":
      return m.season_summary_contributions()
    case "streak":
      return m.season_summary_streak()
    case "month":
      return m.season_story_month_eyebrow()
    case "weekday":
      return m.season_summary_weekday()
    case "languages":
      return m.season_summary_languages()
    case "place":
      // The flag beside the number says where; the label stays short enough for one line.
      return m.season_summary_place_world({ position: fact.position })
  }
}

/** The value of one summary line; languages are drawn as logos, so their text is only a fallback. */
export function summaryValue(fact: SummaryFact, year: number): string {
  switch (fact.kind) {
    case "contributions":
      return number(fact.value)
    case "streak":
      return m.season_summary_streak_value({ days: number(fact.value) })
    case "month":
      return capitalize(monthName(fact.month, year))
    case "weekday":
      return capitalize(weekdayName(fact.day, "long"))
    case "languages":
      return fact.names.join(" · ")
    case "place":
      return `#${number(fact.rank)}`
  }
}
