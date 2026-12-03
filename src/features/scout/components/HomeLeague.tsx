import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { HomeLeagueStory } from "@/features/scout/components/HomeLeagueStory"
import * as m from "@/paraglide/messages.js"

/** Each step lights up while the story beside it plays that part (see `.league-story-step-*`). */
const STEPS = [
  {
    className: "league-story-step-1",
    title: m.home_league_step_create,
    text: m.league_create_hint
  },
  {
    className: "league-story-step-2",
    title: m.home_league_step_invite,
    text: m.home_league_invite
  },
  { className: "league-story-step-3", title: m.home_league_step_race, text: m.home_league_race }
] as const

/**
 * The home page's invitation to the friend league: three steps beside a made-up league that plays them
 * out. It never reads the session, so the cached page is the same for everyone; signing in happens on
 * the league page.
 */
export function HomeLeague() {
  return (
    <section
      className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]"
      aria-labelledby="home-league-heading"
    >
      <div className="flex max-w-md flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 id="home-league-heading" className="text-xl font-semibold">
            {m.league_title()}
          </h2>
          <p className="text-pretty text-muted-foreground">{m.league_lead()}</p>
        </div>
        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step.className} className={cn("flex gap-3", step.className)}>
              <span className="league-story-badge flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums">
                {index + 1}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{step.title()}</span>
                <span className="text-sm text-pretty text-muted-foreground">{step.text()}</span>
              </span>
            </li>
          ))}
        </ol>
        <Link
          to="/{-$lang}/league"
          params={{ lang: getLangParam() }}
          className={buttonVariants({ className: "self-start" })}
        >
          {m.home_league_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <HomeLeagueStory className="mx-auto" />
    </section>
  )
}
