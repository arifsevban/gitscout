import { useEffect, useRef, useState } from "react"
import type { CSSProperties } from "react"

import { Link, useCanGoBack, useHydrated, useNavigate, useRouter } from "@tanstack/react-router"
import { ArrowLeft, Play } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { buttonVariants } from "@/components/ui/button"
import { RecapShareButton } from "@/features/scout/components/RecapShareButton"
import { SeasonCardPanel } from "@/features/scout/components/SeasonCardPanel"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SeasonStory } from "@/features/scout/components/SeasonStory"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import { useRecapAutoplay } from "@/features/scout/hooks/use-recap-autoplay"
import { useSeason } from "@/features/scout/hooks/use-season"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Every recap image shows the New Year face: it is the year's own card. */
const SEASON_FACE: CardOccasion = "new-year"

/** Light snow for the New Year, clearly visible but never in the way. */
const SNOW_FLAKES = 220

type SeasonPageProps = {
  username: string
  /** A past season to show; the current one when missing. */
  year?: number
}

const dayMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

/** Whose report it is: the person's own reads "you", anyone else's reads "they". */
type Voice = "own" | "other"

export function SeasonPage({ username, year }: SeasonPageProps) {
  const { data } = useSeason(username, year)
  const { player, season } = data
  const lang = getLangParam()
  const navigate = useNavigate()
  const router = useRouter()
  // True once the person got here by moving around the site; false on a shared link opened cold.
  const canGoBack = useCanGoBack()
  const { data: viewer } = useViewer()
  // The viewer arrives after the first paint; until then the page reads in the third person.
  const voice: Voice = viewer?.login.toLowerCase() === player.login.toLowerCase() ? "own" : "other"
  // The first screen's panel takes the card's rarity colour and the story's green, like the share image.
  const heroStyle = {
    "--tier": SEASON_SHARE_TIER[data.card.rarity],
    "--season-accent": SEASON_SHARE_ACCENT
  } as CSSProperties
  const shareInput = { card: data.card, season, standing: data.standing, final: data.final }
  // The page is a frame for the story, which opens on arrival. Opened from "Watch my recap" it is open from the
  // first render, which only happens after a navigation in the browser; otherwise it waits for hydration, so the
  // server-drawn page (title and card, for readers and link previews) and the first client render agree.
  const autoplay = useRecapAutoplay()
  const hydrated = useHydrated()
  const [closed, setClosed] = useState(false)
  const storyOpen = (autoplay || hydrated) && !closed
  const playRef = useRef<HTMLButtonElement>(null)
  // Focus returns to the play button only when the page is shown again after the story.
  const focusPlay = useRef(false)

  useEffect(() => {
    if (storyOpen || !focusPlay.current) return
    focusPlay.current = false
    playRef.current?.focus()
  }, [storyOpen])

  const openStory = () => {
    trackRecapEventOnce(season.year, {
      name: "recap_story_opened",
      login: player.login,
      from: "button"
    })
    setClosed(false)
  }

  useEffect(() => {
    if (!hydrated) return
    trackRecapEventOnce(season.year, {
      name: "recap_story_opened",
      login: player.login,
      from: "button"
    })
  }, [hydrated, season.year, player.login])

  // Closing leaves the story where the person came from. A shared link opened cold goes on to the recap's
  // home page, where they can make their own; a past season has no home page of its own, so it stays here.
  const closeStory = () => {
    if (canGoBack) {
      router.history.back()
      return
    }
    if (season.year === SEASON_YEAR) {
      void navigate({ to: "/{-$lang}/recap", params: { lang }, replace: true })
      return
    }
    focusPlay.current = true
    setClosed(true)
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:gap-6 sm:px-6"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      {storyOpen ? (
        <SeasonStory
          report={data}
          voice={voice}
          occasion={SEASON_FACE}
          onClose={closeStory}
          // Browsers only let sound start after a tap; a cold link starts quiet with the switch at hand.
          startMuted={!canGoBack}
          shareInput={shareInput}
        />
      ) : null}
      {/* While the story is open the page under it is out of reach, for the keyboard and screen readers. */}
      <div inert={storyOpen} className="contents">
        {/* Back to the recap's home page; the card itself leads to the profile. */}
        <Link
          to="/{-$lang}/recap"
          params={{ lang }}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ms-2 w-fit ps-2"
          })}
        >
          <ArrowLeft aria-hidden />
          {m.nav_season()}
        </Link>

        {/*
          The first screen, laid out like the home page's hero: on wide screens a story-style panel with the
          title and the green "watch" button at the top left, leaving the outlined year room at the bottom, and the card on the right. Phones stack the title, the card and the buttons, so the card and the
          button fit before any scrolling. The numbers wait below, folded.
        */}
        <section
          style={heroStyle}
          className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_20rem] md:grid-rows-[auto_1fr] md:gap-x-10 md:gap-y-0"
        >
          <div
            aria-hidden
            data-rarity={data.card.rarity}
            className="season-hero col-start-1 row-start-1 md:row-[1/3]"
          >
            <span className="season-hero-year">{season.year}</span>
          </div>
          <div className="relative col-start-1 row-start-1 flex flex-col gap-1.5 p-5 text-center md:px-10 md:pt-10 md:pb-6 md:text-start">
            <p className="font-mono text-xs font-semibold tracking-widest text-(--season-accent) uppercase">
              {m.season_eyebrow()}
            </p>
            <h1 className="season-share-headline season-hero-title text-3xl text-balance text-white sm:text-4xl lg:text-5xl">
              {voice === "own" ? (
                m.season_heading_own({ year: season.year })
              ) : (
                <>
                  {player.name}&nbsp;· {m.season_heading({ year: season.year })}
                </>
              )}
            </h1>
          </div>
          <SeasonCardPanel player={data.card} className="row-start-2 md:col-start-2 md:row-[1/3]" />
          <div className="relative row-start-3 mx-auto flex w-full max-w-80 flex-col gap-2 md:col-start-1 md:row-start-2 md:mx-0 md:max-w-md md:self-start md:px-10 md:pb-10">
            <button
              ref={playRef}
              type="button"
              onClick={openStory}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--season-accent) px-6 font-bold text-black transition-transform duration-150 ease-out outline-none focus-visible:ring-4 focus-visible:ring-white/60 active:scale-[0.97] motion-reduce:transition-none"
            >
              <Play aria-hidden className="size-4 fill-current" />
              {m.season_story_play()}
            </button>
            <RecapShareButton input={shareInput} variant="page" />
            <p className="text-center text-xs text-pretty text-muted-foreground md:text-start md:text-white/70">
              {data.final ? m.season_final() : m.season_through({ date: dayMonth(season.through) })}
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
