import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { LeagueStory } from "@/features/scout/components/LeagueStory"
import * as m from "@/paraglide/messages.js"

/**
 * The home page's invitation to the friend league: a made-up league that plays out a month. It never
 * reads the session, so the cached page is the same for everyone; signing in happens on the league page.
 */
export function HomeLeague() {
  return (
    // A panel of the home "play" pair: the animated league tells the steps, so only the action is left.
    <section
      className="row-span-3 grid grid-rows-subgrid gap-5 text-center"
      aria-labelledby="home-league-heading"
    >
      <div className="flex flex-col gap-1">
        <h2 id="home-league-heading" className="text-xl font-semibold">
          {m.league_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.league_lead()}</p>
      </div>
      <LeagueStory fill className="h-full max-w-none text-start" />
      <Link
        to="/{-$lang}/league"
        params={{ lang: getLangParam() }}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "home_league" })}
        className={buttonVariants({ size: "lg", className: "justify-self-center" })}
      >
        {m.home_league_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </section>
  )
}
