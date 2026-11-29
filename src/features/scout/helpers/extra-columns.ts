import {
  EXTRA_COLUMNS,
  MAX_EXTRA_COLUMNS
} from "@/features/scout/schemas/leaderboard-search.schema"
import type {
  ExtraColumn,
  LeaderboardSearch
} from "@/features/scout/schemas/leaderboard-search.schema"
import type { LeaderboardPlayer } from "@/features/scout/types/player.types"

const SEPARATOR = ","

export function isExtraColumn(id: string): id is ExtraColumn {
  return EXTRA_COLUMNS.some((column) => column === id)
}

export function extraColumnValue(player: LeaderboardPlayer, column: ExtraColumn): number {
  switch (column) {
    case "views":
      return player.views ?? 0
    case "stars":
    case "followers":
      return player.career[column]
    default:
      return player.year[column]
  }
}

/**
 * The added columns in their fixed order, at most `MAX_EXTRA_COLUMNS`; unknown parts are skipped. The sorted
 * column always counts as added, so a link like `?sort=prs` never sorts by a column the reader can't see.
 */
export function parseExtraColumns({
  cols,
  sort
}: Pick<LeaderboardSearch, "cols" | "sort">): ExtraColumn[] {
  const requested = [sort, ...(cols ?? "").split(SEPARATOR).map((part) => part.trim())]
  const unique = [...new Set(requested.filter(isExtraColumn))].slice(0, MAX_EXTRA_COLUMNS)
  return EXTRA_COLUMNS.filter((column) => unique.includes(column))
}

/** An empty list returns undefined so the parameter leaves the URL. */
export function serializeExtraColumns(columns: readonly ExtraColumn[]): string | undefined {
  return columns.length > 0 ? columns.join(SEPARATOR) : undefined
}
