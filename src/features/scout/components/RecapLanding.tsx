import { useState } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { ArrowRight, BadgeCheck, Shuffle } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { recapLandingQueryOptions } from "@/features/scout/api/players.queries"
import type { RecapLandingData } from "@/features/scout/api/recap-landing.functions"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SnowyCard } from "@/features/scout/components/SnowyCard"
import { COUNTRY_FLAGS } from "@/features/scout/constants/country-flag.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number } from "@/features/scout/helpers/player-text"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Snow as on the recap page, a little lighter: the search should stay the calmest thing on the page. */
const SNOW_FLAKES = 160

const SEARCH_ID = "recap-search"

/**
 * The recap link for someone who isn't signed in: a large title, a search among the cards that exist and the
 * GitHub sign-in side by side, how many recaps are ready, and the card of the hour in its New Year face, which
 * opens that recap. Making a card stays on the home page, one link away.
 */
export function RecapLanding() {
  const { data } = useSuspenseQuery(recapLandingQueryOptions())
  const navigate = useNavigate()
  const lang = getLangParam()
  const signIn = useStartGithubLogin("season", "season")

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_auto]">
        <section className="flex max-w-2xl flex-col gap-6 pt-4 sm:pt-8">
          <p className="font-mono text-sm font-semibold text-muted-foreground">
            {m.season_story_open_eyebrow({ year: SEASON_YEAR })}
          </p>
          <h1 className="season-share-headline season-hero-title text-5xl text-balance sm:text-6xl lg:text-7xl">
            {m.recap_landing_title()}
          </h1>
          <p className="max-w-xl font-mono text-pretty text-muted-foreground sm:text-lg">
            {m.recap_landing_lead()}
          </p>

          {/* Side by side on wide screens, equal height; stacked on phones. */}
          <div className="grid max-w-2xl items-start gap-3 sm:grid-cols-2">
            <div className="flex flex-col">
              <label htmlFor={SEARCH_ID} className="sr-only">
                {m.recap_landing_search_label()}
              </label>
              <PlayerCombobox
                id={SEARCH_ID}
                value={null}
                onChange={(player) => {
                  if (!player) return
                  void navigate({
                    to: "/{-$lang}/u/$username/recap",
                    params: { lang, username: player.login },
                    search: {}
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
              {/* Signing in is what verifies a card, so the seal is what it promises. */}
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground sm:justify-start">
                <BadgeCheck aria-hidden className="size-4 shrink-0 text-verified" />
                {m.recap_landing_verified()}
              </p>
              {signIn.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {m.login_failed()}
                </p>
              ) : null}
            </div>
          </div>

          <Proof data={data} />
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
        </section>
        <FeaturedRecapCard players={data.featured[getLocale() === "tr" ? "tr" : "world"]} />
      </div>
    </main>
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
            const Flag = COUNTRY_FLAGS[country]
            return (
              <li
                key={country}
                className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-background"
              >
                <Flag
                  role="img"
                  aria-label={countryName(country)}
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
 * The home page's card of the hour, in its New Year face, opening that person's recap. "Another card" walks
 * through the same featured order as the home page, in the browser only; the server always draws the first.
 */
function FeaturedRecapCard({ players }: { players: readonly ListPlayer[] }) {
  const [offset, setOffset] = useState(0)
  const lang = getLangParam()
  const player = players[offset % Math.max(players.length, 1)]
  if (!player) return null

  return (
    <div className="mx-auto flex w-full max-w-80 flex-col items-center gap-4 pt-6 lg:mx-0 lg:w-80">
      <Link
        to="/{-$lang}/u/$username/recap"
        params={{ lang, username: player.login }}
        search={{}}
        aria-label={m.recap_landing_showcase_open({ name: player.name })}
        className="w-full rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
          aria-live="polite"
          className="min-w-0 truncate text-sm font-medium underline-offset-4 hover:underline"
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
