import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { readShared, writeShared } from "@/lib/shared-cache"

import { loadSeasonReport } from "@/features/scout/api/players.functions"
import { SPECIAL_CARDS_SAMPLE_LOGIN } from "@/features/scout/constants/profile.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import type { SeasonReport } from "@/features/scout/types/season.types"

/**
 * Whose recap the landing page shows: the site owner's, the same card the special cards page shows. A real
 * recap that never changes hands, so the preview is always one the owner agreed to show.
 */
const SHOWCASE_LOGIN = SPECIAL_CARDS_SAMPLE_LOGIN

/** The season moves a little each day; a few hours old is fine for a preview. */
const SHOWCASE_TTL_SECONDS = 6 * 60 * 60

/** Bump when the report's shape changes: the shared cache outlives deployments. */
const SHOWCASE_FORMAT = 1

// The report is our own server's output, read back from our own cache; checking every field buys nothing.
const reportSchema = z.custom<SeasonReport>(
  (value) => typeof value === "object" && value !== null && "season" in value && "card" in value
)

/**
 * The showcase recap for the recap link's landing page. Kept in the shared cache, so a page view costs one
 * cache read; the database is read (profile and calendar, never GitHub) only when the cached copy has expired.
 * Null when the showcase player has no season to show.
 */
export const getRecapPreview = createServerFn({ method: "GET" }).handler(
  async (): Promise<SeasonReport | null> => {
    const key = `recap-preview:${SHOWCASE_FORMAT}:${SHOWCASE_LOGIN}:${SEASON_YEAR}`
    const cached = await readShared(key, reportSchema)
    if (cached) return cached
    try {
      const report = await loadSeasonReport({ username: SHOWCASE_LOGIN, locale: "en" })
      await writeShared(key, report, SHOWCASE_TTL_SECONDS)
      return report
    } catch (error) {
      // The landing page works without its preview; the failure is reported, not shown.
      console.error("[recap] showcase unavailable", error)
      return null
    }
  }
)
