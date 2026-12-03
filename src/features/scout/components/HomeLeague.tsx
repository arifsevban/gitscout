import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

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
      className="row-span-3 grid grid-rows-subgrid gap-4"
      aria-labelledby="home-league-heading"
    >
      <LeagueStory fill className="h-full max-w-none" />
      <div className="flex flex-col gap-1">
        <h2 id="home-league-heading" className="text-xl font-semibold">
          {m.league_title()}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{m.league_lead()}</p>
      </div>
      <Link
        to="/{-$lang}/league"
        params={{ lang: getLangParam() }}
        className={buttonVariants({ size: "lg", className: "self-end justify-self-start" })}
      >
        {m.home_league_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </section>
  )
}
