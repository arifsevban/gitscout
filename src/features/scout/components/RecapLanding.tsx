import type { CSSProperties, ReactNode } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { cn } from "cn"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { recapPreviewQueryOptions } from "@/features/scout/api/players.queries"
import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import type { SeasonStoryKind } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** Snow as on the recap page, a little lighter: the form should stay the calmest thing on the page. */
const SNOW_FLAKES = 160

/** The small screens beside the phone: a taste of the story, not all of it. */
const THUMB_KINDS: readonly SeasonStoryKind[] = ["volume", "month", "languages"]

/**
 * The recap link for someone who isn't signed in: what the recap looks like, drawn from a made-up developer,
 * and two ways in. A GitHub username opens that person's recap (making the card first when there is none);
 * signing in opens one's own.
 */
export function RecapLanding() {
  const { data: preview } = useSuspenseQuery(recapPreviewQueryOptions())
  const signIn = useStartGithubLogin("season", "season")
  const style = {
    "--tier": SEASON_SHARE_TIER[preview?.card.rarity ?? "gold"],
    "--season-accent": SEASON_SHARE_ACCENT
  } as CSSProperties

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-x-clip px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      <section
        style={style}
        className="season-hero grid grid-cols-1 items-center gap-8 p-5 sm:p-8 md:grid-cols-[1fr_auto] md:gap-10 md:p-10"
      >
        <span aria-hidden className="season-hero-year">
          {SEASON_YEAR}
        </span>
        <div className="relative flex flex-col gap-4 text-center md:text-start">
          <p className="font-mono text-xs font-semibold tracking-widest text-(--season-accent)">
            {m.season_story_open_eyebrow({ year: SEASON_YEAR })}
          </p>
          <h1 className="season-share-headline season-hero-title text-4xl text-balance text-white sm:text-5xl lg:text-6xl">
            {m.recap_landing_title({ year: SEASON_YEAR })}
          </h1>
          <p className="text-base text-pretty text-white/75 md:max-w-md">
            {m.recap_landing_lead()}
          </p>
          <div className="mt-2 flex w-full flex-col gap-3">
            <AddPlayerForm variant="command" destination="recap" />
            <p className="flex items-center gap-3 font-mono text-xs text-white/60 uppercase">
              <span aria-hidden className="h-px flex-1 bg-white/15" />
              {m.recap_landing_or()}
              <span aria-hidden className="h-px flex-1 bg-white/15" />
            </p>
            <button
              type="button"
              onClick={() => signIn.mutate()}
              disabled={signIn.isPending}
              aria-busy={signIn.isPending}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/12 px-6 font-semibold text-white transition-colors outline-none hover:bg-white/18 focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60"
            >
              <GithubMark />
              {m.login_continue_github()}
            </button>
            {signIn.isError ? (
              <p role="alert" className="text-sm text-destructive">
                {m.login_failed()}
              </p>
            ) : null}
          </div>
        </div>
        {preview ? <RecapPreview report={preview} /> : null}
      </section>
    </main>
  )
}

/**
 * The sample recap: its summary in a phone frame and three of its screens beside it. The real screens, still
 * and scaled down, so the page shows exactly what the recap looks like.
 */
function RecapPreview({ report }: { report: SeasonReport }) {
  const slides = seasonStorySlides(report)
  const summary = slides.at(-1)
  const thumbs = THUMB_KINDS.flatMap((kind) => slides.find((slide) => slide.kind === kind) ?? [])
  if (!summary) return null

  return (
    <figure className="relative mx-auto flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={m.recap_landing_preview_label()}
        className="flex items-center gap-3"
      >
        <div className="flex flex-col gap-2 [--s:0.12] sm:[--s:0.15]">
          {thumbs.map((slide) => (
            <Scaled key={slide.kind} className="rounded-lg ring-1 ring-white/15">
              <SeasonStoryStill report={report} slide={slide} voice="other" occasion="new-year" />
            </Scaled>
          ))}
        </div>
        <div className="rounded-[2rem] bg-black p-2 shadow-2xl ring-1 ring-white/20 [--s:0.4] sm:[--s:0.46]">
          <Scaled className="rounded-[1.5rem]">
            <SeasonStoryStill report={report} slide={summary} voice="other" occasion="new-year" />
          </Scaled>
        </div>
      </div>
      <figcaption className="font-mono text-xs text-white/60">
        {m.recap_landing_preview_caption({ name: report.card.name })}
      </figcaption>
    </figure>
  )
}

/** A story screen drawn at its own size and scaled by the parent's `--s`, taking only the scaled room. */
function Scaled({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      inert
      style={{
        width: `calc(${STORY_FRAME.width}px * var(--s))`,
        height: `calc(${STORY_FRAME.height}px * var(--s))`
      }}
      className={cn("relative shrink-0 overflow-hidden", className)}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
        style={{ transform: "scale(var(--s))" }}
      >
        {children}
      </div>
    </div>
  )
}
