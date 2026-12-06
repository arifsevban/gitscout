import { useQueries } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowUpRight, Star } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { playersByLoginQueryOptions } from "@/features/scout/api/players.queries"
import { CardTilt } from "@/features/scout/components/CardTilt"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import {
  GITHUB_STAR_LOGIN_BATCHES,
  GITHUB_STARS_PROGRAM_URL
} from "@/features/scout/constants/github-star.constants"
import * as m from "@/paraglide/messages.js"

// Four 256px cards and 24px column gaps fill max-w-6xl; descriptionless cards stay legible at this size.
const GRID_CLASS =
  "grid justify-items-center gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-4 xl:gap-x-6"

/**
 * Showcase of every GitHub Stars member's card, in name order.
 * Members without a Gitscout card yet are left out rather than shown as placeholders.
 */
export function GithubStarsPage() {
  const lang = getLangParam()
  const players = useQueries({
    queries: GITHUB_STAR_LOGIN_BATCHES.map((logins) => playersByLoginQueryOptions(logins)),
    combine: (results) =>
      results
        .flatMap((result) => result.data ?? [])
        .sort((a, b) => a.name.localeCompare(b.name, lang))
  })

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6 xl:max-w-6xl"
    >
      <div className="flex flex-col gap-4">
        <PageHeader title={m.github_stars_title()} className="max-w-3xl">
          <p className="font-mono text-pretty text-muted-foreground">{m.github_stars_lead()}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {/* The leaderboard has the same people behind its GitHub Star filter, for comparing scores. */}
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang }}
              search={{ program: "star" }}
              className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
            >
              <Star aria-hidden />
              {m.github_stars_on_leaderboard()}
            </Link>
            {/* GitHub's own member list, so anyone can check who is in the program. */}
            <a
              href={GITHUB_STARS_PROGRAM_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({
                  name: "outbound_clicked",
                  target: "github_stars_program",
                  placement: "github_stars"
                })
              }
              className={buttonVariants({ variant: "link", className: "h-auto w-fit px-0" })}
            >
              {m.github_stars_program_link()}
              <ArrowUpRight aria-hidden />
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
          </div>
        </PageHeader>
      </div>

      <section aria-label={m.github_stars_title()} className="pt-2 pb-6">
        <ul className={GRID_CLASS}>
          {players.map((player) => (
            <li key={player.login} className="w-full max-w-80 xl:max-w-64">
              <div data-rarity={player.rarity} className="relative xl:h-96 xl:w-64">
                <div
                  aria-hidden
                  className="scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10"
                />
                {/* Wide screens fit four cards in the page; the scale sits outside the card itself. */}
                <div className="xl:w-80 xl:origin-top-left xl:scale-80">
                  <Link
                    to="/{-$lang}/u/$username"
                    params={{ lang, username: player.login }}
                    aria-label={m.duel_open_card({ name: player.name })}
                    className="card-lift relative block rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                  >
                    <CardTilt>
                      <PlayerCard player={player} occasion="github-star" />
                    </CardTilt>
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
