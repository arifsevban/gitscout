import { createFileRoute } from "@tanstack/react-router"

import { isAuthorizedCron, refreshStalePlayers } from "@/features/scout/api/refresh-players.api"
import { rescoreOutdatedPlayers } from "@/features/scout/api/rescore-players.api"
import { freezeClosedSeasons } from "@/features/scout/api/season-freeze.api"
import { snapshotPlayers } from "@/features/scout/api/snapshot-players.api"
import { captureYearEndCards } from "@/features/scout/api/year-end-cards.api"
import { REFRESH } from "@/features/scout/constants/scoring.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"

/** Runs that start in the hour's first minutes also do the hourly database steps; the cron runs every two. */
const HOURLY_WINDOW_MINUTES = 2

/**
 * Vercel Cron calls this every two minutes so stale cards refresh as fast as the GitHub reserve allows. The
 * database steps (rescoring, the weekly snapshot, year-end cards, closed seasons) run only in the first run of
 * each hour, as before, so database traffic does not grow with the refresh rate. The one exception is the
 * first day after a season closes, when every run freezes seasons.
 */
export const Route = createFileRoute("/api/cron/refresh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCron(request.headers.get("authorization"))) {
          return new Response("Unauthorized", { status: 401 })
        }
        // Rescoring comes first: the snapshot waits until every card carries the current formula.
        const startedAt = Date.now()
        const hourly = new Date(startedAt).getUTCMinutes() < HOURLY_WINDOW_MINUTES
        const rescore = hourly ? await rescoreOutdatedPlayers() : null
        // Geçmiş kaydı kısa sürer; yenilemenin süre bütçesini kullanmasın diye önce yazılır.
        const snapshot = hourly ? await snapshotPlayers() : null
        // The year's cards are kept before the refresh can change any of them.
        const yearEnd = hourly ? await captureYearEndCards() : null
        // Freezing the closed season comes before the refresh. It decides itself when to run: every run on
        // the first day after the season closes, hourly runs for the rest of January, never otherwise.
        const seasons = await freezeClosedSeasons(SEASON_YEAR, { hourly })
        // The steps above spend part of the refresh's budget, so the whole run stays as long as before.
        const refresh = await refreshStalePlayers(
          Date.now,
          REFRESH.timeBudgetMs - (Date.now() - startedAt)
        )
        return Response.json(
          { ...refresh, rescore, snapshot, yearEnd, seasons },
          {
            headers: { "Cache-Control": "no-store" }
          }
        )
      }
    }
  }
})
