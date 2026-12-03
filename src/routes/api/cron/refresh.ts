import { createFileRoute } from "@tanstack/react-router"

import { isAuthorizedCron, refreshStalePlayers } from "@/features/scout/api/refresh-players.api"
import { rescoreOutdatedPlayers } from "@/features/scout/api/rescore-players.api"
import { freezeClosedSeasons } from "@/features/scout/api/season-freeze.api"
import { snapshotPlayers } from "@/features/scout/api/snapshot-players.api"
import { captureYearEndCards } from "@/features/scout/api/year-end-cards.api"
import { REFRESH } from "@/features/scout/constants/scoring.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"

/**
 * Vercel Cron saatte bir çağırır. Zamanı geldiyse puan ve sıra geçmişine yeni bir tur yazar, sonra verisi
 * bir haftadan eski birkaç kartı yeniler. Cards scored by an older formula are rescored first.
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
        const rescore = await rescoreOutdatedPlayers()
        // Geçmiş kaydı kısa sürer; yenilemenin süre bütçesini kullanmasın diye önce yazılır.
        const snapshot = await snapshotPlayers()
        // The year's cards are kept before the refresh can change any of them.
        const yearEnd = await captureYearEndCards()
        // Freezing the closed season comes before the refresh, which overwrites the rolling calendar.
        const seasons = await freezeClosedSeasons(SEASON_YEAR)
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
