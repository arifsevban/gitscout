import { useState } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowRight, Play, Plus, Shuffle } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button, buttonVariants } from "@/components/ui/button"
import { recapLandingQueryOptions } from "@/features/scout/api/players.queries"
import type { RecapLandingData } from "@/features/scout/api/recap-landing.functions"
import type { SeasonEntry } from "@/features/scout/api/season-entry.functions"
import { FlagImage } from "@/features/scout/components/FlagImage"
import { HeroDotField } from "@/features/scout/components/HeroDotField"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SnowyCard } from "@/features/scout/components/SnowyCard"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number } from "@/features/scout/helpers/player-text"
import { sameLogin } from "@/features/scout/helpers/same-login"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { useRecapStorySource } from "@/features/scout/hooks/use-recap-story-source"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Snow as on the recap page, a little lighter: the search should stay the calmest thing on the page. */
const SNOW_FLAKES = 160

const SEARCH_ID = "recap-search"

/**
 * The recap's home page: a large title, a search among the cards that exist, the main action beside it, how many
 * recaps are ready, and a New Year card that opens its recap. Signed out, the action is the GitHub sign-in and
 * the card is the card of the hour; signed in with a card, the action plays the person's own recap and their
 * card comes first; signed in without one, the action makes the card. Making a card stays on the home page.
 */
export function RecapLanding({ entry }: { entry: SeasonEntry }) {
  const { data } = useSuspenseQuery(recapLandingQueryOptions())
  const navigate = useNavigate()
  const lang = getLangParam()
  const storySource = useRecapStorySource()
  const own = entry?.card ?? null
  const featured = data.featured[getLocale() === "tr" ? "tr" : "world"]
  // The person's own card leads; "Another card" still walks through the featured ones and back to it.
  const cards = own
    ? [own, ...featured.filter((player) => !sameLogin(player.login, own.login))]
    : featured

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <div className="home-hero recap-hero relative isolate grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        {/* The home hero's glow and dots; every card here wears its New Year face, so the tint stays wintry. */}
        <div aria-hidden className="home-hero-bg">
          <HeroDotField />
        </div>
        <section className="flex max-w-2xl flex-col gap-5 pt-4 sm:pt-8">
          <h1 className="season-share-headline text-5xl text-balance sm:text-6xl lg:text-7xl">
            {own ? m.recap_landing_title_own({ year: SEASON_YEAR }) : m.recap_landing_title()}
          </h1>
          <p className="max-w-xl font-mono text-pretty text-muted-foreground sm:text-lg">
            {m.recap_landing_lead()}
          </p>

          {/* Side by side on wide screens, equal height; stacked on phones. */}
          <div className="grid max-w-2xl items-start gap-3 sm:grid-cols-2">
            <div className="flex flex-col">
              <label htmlFor={SEARCH_ID} className="sr-only">
                {own ? m.recap_landing_search_label_other() : m.recap_landing_search_label()}
              </label>
              <PlayerCombobox
                id={SEARCH_ID}
                value={null}
                onChange={(player) => {
                  if (!player) return
                  void navigate({
                    to: "/{-$lang}/u/$username/recap",
                    params: { lang, username: player.login },
                    search: {},
                    state: { recapFrom: storySource }
                  })
                }}
                placeholder={m.recap_landing_search_placeholder()}
                inputClassName="h-12 w-full text-base"
                noMatch={
                  <span className="flex flex-col items-center gap-1">
                    {m.recap_landing_no_card()}
                    <Link
                      to="/{-$lang}"
                      params={{ lang }}
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      {m.recap_landing_create_now()}
                    </Link>
                  </span>
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              {own ? (
                <WatchOwnRecap login={own.login} />
              ) : entry ? (
                <Link
                  to="/{-$lang}"
                  params={{ lang }}
                  className={cn(buttonVariants({ size: "lg" }), "h-12")}
                >
                  <Plus aria-hidden />
                  {m.recap_landing_create_card()}
                </Link>
              ) : (
                <SignInButton />
              )}
            </div>
          </div>

          <Proof data={data} />
          {/* Only for someone who may not have a card; a signed-in person's action already says what to do. */}
          {entry ? null : (
            <p className="text-sm text-muted-foreground">
              {m.recap_landing_no_card_cta()}{" "}
              <Link
                to="/{-$lang}"
                params={{ lang }}
                className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline"
              >
                {m.recap_landing_create_now()}
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </p>
          )}
        </section>
        <FeaturedRecapCard players={cards} />
      </div>
    </main>
  )
}

/** Plays the person's own recap: their recap page opens with the story already running. */
function WatchOwnRecap({ login }: { login: string }) {
  const lang = getLangParam()
  const storySource = useRecapStorySource()
  return (
    <Link
      to="/{-$lang}/u/$username/recap"
      params={{ lang, username: login }}
      search={{}}
      state={{ recapFrom: storySource }}
      className={cn(buttonVariants({ size: "lg" }), "h-12")}
    >
      <Play aria-hidden className="fill-current" />
      {m.recap_landing_watch_own()}
    </Link>
  )
}

/** The GitHub sign-in, which comes back to the person's own recap. */
function SignInButton() {
  const signIn = useStartGithubLogin("season", "season")
  return (
    <>
      <Button
        size="lg"
        className="h-12"
        onClick={() => signIn.mutate()}
        disabled={signIn.isPending}
        aria-busy={signIn.isPending}
      >
        <GithubMark />
        {m.login_continue_github()}
      </Button>
      {signIn.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {m.login_failed()}
        </p>
      ) : null}
    </>
  )
}

/** How many recaps are ready, with the flags of the most common countries, as on the home page. */
function Proof({ data }: { data: RecapLandingData }) {
  if (data.total === 0) return null
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      {data.countries.top.length > 0 ? (
        <ul className="flex shrink-0 -space-x-1.5">
          {data.countries.top.map((country) => {
            return (
              <li
                key={country}
                className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-background"
              >
                <FlagImage
                  src={COUNTRY_FLAG_URLS[country]}
                  label={countryName(country)}
                  className="h-full w-auto max-w-none shrink-0"
                />
              </li>
            )
          })}
        </ul>
      ) : null}
      <p>
        {m.recap_landing_proof({ count: number(data.total) })}
        {data.countries.total > 0 ? (
          <span className="whitespace-nowrap">
            {" "}
            · {m.home_proof_countries({ count: number(data.countries.total) })}
          </span>
        ) : null}
      </p>
    </div>
  )
}

/**
 * A New Year card opening that person's recap: the signed-in person's own first, otherwise the home page's card
 * of the hour. "Another card" walks through the featured order in the browser; the server draws the first.
 */
function FeaturedRecapCard({ players }: { players: readonly ListPlayer[] }) {
  const [offset, setOffset] = useState(0)
  const lang = getLangParam()
  const storySource = useRecapStorySource()
  const player = players[offset % Math.max(players.length, 1)]
  if (!player) return null

  return (
    <div className="mx-auto flex w-full max-w-80 flex-col items-center gap-3 lg:mx-0 lg:w-80">
      <Link
        to="/{-$lang}/u/$username/recap"
        params={{ lang, username: player.login }}
        search={{}}
        state={{ recapFrom: storySource }}
        aria-label={m.recap_landing_showcase_open({ name: player.name })}
        className="w-full rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {/* `key` restarts the swap animation on each change; the first card has none, so LCP isn't held. */}
        <div key={offset} className={cn("flex justify-center", offset > 0 && "card-swap")}>
          <SnowyCard player={player} />
        </div>
      </Link>
      <div className="flex w-full items-center justify-between gap-3">
        <Link
          to="/{-$lang}/u/$username/recap"
          params={{ lang, username: player.login }}
          search={{}}
          state={{ recapFrom: storySource }}
          aria-live="polite"
          className="min-w-0 text-sm font-medium text-pretty underline-offset-4 hover:underline"
        >
          {m.recap_landing_watch({ name: player.name })}
        </Link>
        {players.length > 1 ? (
          <Button variant="ghost" size="sm" onClick={() => setOffset((value) => value + 1)}>
            <Shuffle aria-hidden />
            {m.featured_next()}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
