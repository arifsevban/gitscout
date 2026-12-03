import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { LeaguePreview } from "@/features/scout/components/LeaguePreview"
import * as m from "@/paraglide/messages.js"

/**
 * The home page's invitation to the friend league: what it is beside a made-up league. It never reads
 * the session, so the cached page is the same for everyone; signing in happens on the league page.
 */
export function HomeLeague() {
  return (
    <section
      className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]"
      aria-labelledby="home-league-heading"
    >
      <div className="flex max-w-md flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 id="home-league-heading" className="text-xl font-semibold">
            {m.league_title()}
          </h2>
          <p className="text-pretty text-muted-foreground">{m.league_lead()}</p>
          <p className="text-sm text-pretty text-muted-foreground">{m.home_league_rules()}</p>
        </div>
        <Link
          to="/{-$lang}/league"
          params={{ lang: getLangParam() }}
          className={buttonVariants({ className: "self-start" })}
        >
          {m.home_league_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <LeaguePreview className="mx-auto" />
    </section>
  )
}
