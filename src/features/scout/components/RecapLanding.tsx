import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { recapPreviewQueryOptions } from "@/features/scout/api/players.queries"
import { PlayerCombobox } from "@/features/scout/components/PlayerCombobox"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** Snow as on the recap page, a little lighter: the search should stay the calmest thing on the page. */
const SNOW_FLAKES = 160

const SEARCH_ID = "recap-search"

/**
 * The recap link for someone who isn't signed in, laid out like the home page's hero: the title and a search
 * among the cards that exist on one side, a sample recap's summary in a phone on the other. Picking a card
 * opens its recap; signing in opens one's own. Making a card stays on the home page.
 */
export function RecapLanding() {
  const { data: preview } = useSuspenseQuery(recapPreviewQueryOptions())
  const navigate = useNavigate()
  const lang = getLangParam()
  const signIn = useStartGithubLogin("season", "season")

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        <section className="flex max-w-2xl flex-col gap-5 pt-4 sm:pt-8">
          <p className="font-mono text-sm font-semibold text-muted-foreground">
            {m.season_story_open_eyebrow({ year: SEASON_YEAR })}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {m.recap_landing_title({ year: SEASON_YEAR })}
          </h1>
          <p className="max-w-xl font-mono text-pretty text-muted-foreground sm:text-lg">
            {m.recap_landing_lead()}
          </p>
          <div className="flex max-w-xl flex-col gap-2">
            <label htmlFor={SEARCH_ID} className="text-sm font-medium">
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
                    {m.recap_landing_create()}
                  </Link>
                </span>
              }
            />
          </div>
          <div className="flex max-w-xl flex-col gap-2">
            <p className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
              <span aria-hidden className="h-px flex-1 bg-border" />
              {m.recap_landing_or()}
              <span aria-hidden className="h-px flex-1 bg-border" />
            </p>
            <Button
              variant="outline"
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
          </div>
        </section>
        {preview ? <RecapPreview report={preview} /> : null}
      </div>
    </main>
  )
}

/**
 * The sample recap's summary in a phone frame: the real screen, still and scaled down, so the page shows
 * exactly what the recap looks like. The sample has no recap of its own, so its address is left out.
 */
function RecapPreview({ report }: { report: SeasonReport }) {
  const summary = seasonStorySlides(report).at(-1)
  if (!summary) return null

  return (
    <figure className="mx-auto flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={m.recap_landing_preview_label()}
        className="rounded-[2.25rem] bg-neutral-950 p-2.5 shadow-2xl ring-1 ring-black/10 [--s:0.56] sm:[--s:0.6] dark:ring-white/15"
      >
        <div
          aria-hidden
          inert
          style={{
            width: `calc(${STORY_FRAME.width}px * var(--s))`,
            height: `calc(${STORY_FRAME.height}px * var(--s))`
          }}
          className="relative overflow-hidden rounded-[1.75rem]"
        >
          <div
            className="pointer-events-none absolute top-0 left-0 origin-top-left"
            style={{ transform: "scale(var(--s))" }}
          >
            <SeasonStoryStill
              report={report}
              slide={summary}
              voice="other"
              occasion="new-year"
              showAddress={false}
            />
          </div>
        </div>
      </div>
      <figcaption className="font-mono text-xs text-muted-foreground">
        {m.recap_landing_preview_caption({ name: report.card.name })}
      </figcaption>
    </figure>
  )
}
