import type { ExtraColumn } from "@/features/scout/schemas/leaderboard-search.schema"
import * as m from "@/paraglide/messages.js"

const SHORT = {
  prs: m.year_prs,
  reviews: m.year_reviews,
  issues: m.year_issues,
  activeDays: m.col_active_days,
  stars: m.duel_row_stars,
  followers: m.duel_row_followers
} satisfies Record<ExtraColumn, () => string>

/** The full names carry the period, since the header alone doesn't say the counts cover the last 12 months. */
const LABEL = {
  prs: m.duel_row_prs,
  reviews: m.duel_row_reviews,
  issues: m.col_issues_label,
  activeDays: m.duel_row_active_days,
  stars: m.duel_row_stars,
  followers: m.duel_row_followers
} satisfies Record<ExtraColumn, () => string>

export function extraColumnShort(column: ExtraColumn): string {
  return SHORT[column]()
}

export function extraColumnLabel(column: ExtraColumn): string {
  return LABEL[column]()
}
