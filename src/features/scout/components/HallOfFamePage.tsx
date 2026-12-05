import { useQueries } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Trophy } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/features/scout/api/players.queries"
import { CardTilt } from "@/features/scout/components/CardTilt"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import {
  CREATOR_CARDS,
  CREATOR_LOGIN_BATCHES
} from "@/features/scout/constants/creator-cards.constants"
import { toFallbackCreatorPlayer } from "@/features/scout/helpers/creator-card"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

// Matches SpecialCardsPage's 3-column rhythm (three 304px cards and 32px column gaps fill max-w-5xl).
const GRID_CLASS = "grid justify-items-center gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-3"

/**
 * Dedicated Hall of Fame showcase for custom signature cards honoring notable developers.
 * Live Gitscout profiles are preferred when available, falling back cleanly otherwise.
 */
export function HallOfFamePage() {
  const lang = getLangParam()
  const livePlayers = useQueries({
    queries: CREATOR_LOGIN_BATCHES.map((logins) => playersByLoginQueryOptions(logins)),
    combine: (results) => results.flatMap((result) => result.data ?? [])
  })

  const byLogin = new Map<string, ListPlayer>(
    livePlayers.map((player) => [player.login.toLowerCase(), player])
  )

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <div className="flex flex-col gap-4">
        <PageHeader title={m.hall_of_fame_title()} className="max-w-3xl">
          <p className="font-mono text-pretty text-muted-foreground">{m.hall_of_fame_lead()}</p>
          <p className="text-sm text-balance text-muted-foreground">{m.hall_of_fame_sublead()}</p>
          {/* The creators also have a filter on the leaderboard; this opens it, so they can be compared there. */}
          <Link
            to="/{-$lang}/leaderboard"
            params={{ lang }}
            search={{ hof: 1 }}
            className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
          >
            <Trophy aria-hidden />
            {m.hall_of_fame_on_leaderboard()}
          </Link>
        </PageHeader>
      </div>

      <section aria-label={m.hall_of_fame_title()} className="pt-2 pb-6">
        <ul className={GRID_CLASS}>
          {CREATOR_CARDS.map((creator) => {
            const player =
              byLogin.get(creator.login.toLowerCase()) ?? toFallbackCreatorPlayer(creator)
            return (
              <li key={creator.id} className="w-full max-w-80 xl:max-w-76">
                <div
                  data-rarity={player.rarity}
                  style={{ "--frame-2": creator.theme.line }}
                  className="relative xl:h-114 xl:w-76"
                >
                  <div
                    aria-hidden
                    className="scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10"
                  />
                  {/* Wide screens fit three cards in the page; the scale sits outside the card itself. */}
                  <div className="xl:w-80 xl:origin-top-left xl:scale-95">
                    <Link
                      to="/{-$lang}/u/$username"
                      params={{ lang, username: creator.login }}
                      aria-label={m.duel_open_card({ name: player.name })}
                      className="card-lift relative block rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                    >
                      <CardTilt>
                        <PlayerCard player={player} occasion={creator.id} />
                      </CardTilt>
                    </Link>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
