import type { CSSProperties } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Code,
  Flame,
  ImageDown,
  ListOrdered
} from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { recapLandingQueryOptions } from "@/features/scout/api/players.queries"
import type { RecapLandingData } from "@/features/scout/api/recap-landing.functions"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import { COUNTRY_FLAGS } from "@/features/scout/constants/country-flag.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number } from "@/features/scout/helpers/player-text"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** Snow as on the recap page, a little lighter: the search should stay the calmest thing on the page. */
const SNOW_FLAKES = 160

const SEARCH_ID = "recap-search"

/** Where each phone of the fan sits: the first in front, the others tilted behind it. */
const FAN = [
  "relative z-20 [--s:0.46] sm:[--s:0.52]",
  "absolute top-10 left-1/2 z-10 -translate-x-[105%] -rotate-[8deg] opacity-90 [--s:0.36] sm:[--s:0.42]",
  "absolute top-10 left-1/2 z-10 translate-x-[5%] rotate-[8deg] opacity-90 [--s:0.36] sm:[--s:0.42]"
] as const

/**
 * The recap link for someone who isn't signed in. The home page's hero layout, with the recap's own type: a
 * large title, a search among the cards that exist and the GitHub sign-in side by side, how many recaps are
 * ready, and a fan of real recaps that open when tapped. Below, what the story holds. Making a card stays on
 * the home page, one link away.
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
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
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
        {data.showcase.length > 0 ? <Showcase reports={data.showcase} /> : null}
      </div>

      <Features />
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
 * Real recaps as a fan of phones, the first in front. Each is the real summary screen, still and scaled down,
 * and opens that recap when tapped.
 */
function Showcase({ reports }: { reports: readonly SeasonReport[] }) {
  const lang = getLangParam()
  return (
    <figure className="flex flex-col items-center gap-4">
      <div className="relative flex justify-center px-10 pt-2">
        {reports.slice(0, FAN.length).map((report, index) => {
          const summary = seasonStorySlides(report).at(-1)
          if (!summary) return null
          return (
            <Link
              key={report.card.login}
              to="/{-$lang}/u/$username/recap"
              params={{ lang, username: report.card.login }}
              search={{}}
              aria-label={m.recap_landing_showcase_open({ name: report.card.name })}
              className={cn(
                "block rounded-[2rem] bg-neutral-950 p-2 shadow-2xl ring-1 ring-black/10 transition-transform duration-200 ease-out outline-none hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-ring/60 motion-reduce:transition-none dark:ring-white/15",
                FAN[index]
              )}
            >
              <Phone report={report} slide={summary} />
            </Link>
          )
        })}
      </div>
      <figcaption className="font-mono text-xs text-muted-foreground">
        {m.recap_landing_showcase_caption()}
      </figcaption>
    </figure>
  )
}

/** One story screen at its own size, scaled by the parent's `--s` and taking only the scaled room. */
function Phone({ report, slide }: { report: SeasonReport; slide: SeasonStorySlide }) {
  const size = {
    width: `calc(${STORY_FRAME.width}px * var(--s))`,
    height: `calc(${STORY_FRAME.height}px * var(--s))`
  } satisfies CSSProperties
  return (
    <div aria-hidden inert style={size} className="relative overflow-hidden rounded-[1.5rem]">
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{ transform: "scale(var(--s))" }}
      >
        <SeasonStoryStill report={report} slide={slide} voice="other" occasion="new-year" />
      </div>
    </div>
  )
}

const FEATURES = [
  {
    id: "peak",
    icon: CalendarDays,
    tint: "bg-chart-home/15 text-chart-home",
    title: m.recap_landing_feature_peak_title,
    text: m.recap_landing_feature_peak
  },
  {
    id: "streak",
    icon: Flame,
    tint: "bg-destructive/12 text-destructive",
    title: m.recap_landing_feature_streak_title,
    text: m.recap_landing_feature_streak
  },
  {
    id: "languages",
    icon: Code,
    tint: "bg-success/12 text-success",
    title: m.recap_landing_feature_languages_title,
    text: m.recap_landing_feature_languages
  },
  {
    id: "rank",
    icon: ListOrdered,
    tint: "bg-verified/12 text-verified",
    title: m.recap_landing_feature_rank_title,
    text: m.recap_landing_feature_rank
  },
  {
    id: "share",
    icon: ImageDown,
    tint: "bg-github-star/15 text-github-star",
    title: m.recap_landing_feature_share_title,
    text: m.recap_landing_feature_share
  }
] as const

/** What the story holds, one short line each. */
function Features() {
  return (
    <section aria-labelledby="recap-features" className="flex flex-col gap-4">
      <h2 id="recap-features" className="text-xl font-semibold">
        {m.recap_landing_features_title()}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {FEATURES.map(({ id, icon: Icon, tint, title, text }) => (
          <li key={id} className="surface flex flex-col gap-2 p-3 sm:gap-3 sm:p-4">
            <span className={cn("grid size-9 place-items-center rounded-lg", tint)}>
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="font-semibold">{title()}</span>
            <span className="text-sm text-pretty text-muted-foreground">{text()}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
