import { useCallback, useEffect, useRef, useState } from "react"
import type { CSSProperties } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowLeft, Check, ChevronDown, Download, Play, RotateCcw, Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { Button, buttonVariants } from "@/components/ui/button"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonCardPanel } from "@/features/scout/components/SeasonCardPanel"
import { SeasonCeremony } from "@/features/scout/components/SeasonCeremony"
import type { CeremonyFact } from "@/features/scout/components/SeasonCeremony"
import { SeasonShareImage } from "@/features/scout/components/SeasonShareImage"
import { SeasonShareSection } from "@/features/scout/components/SeasonShareSection"
import { SeasonSnow } from "@/features/scout/components/SeasonSnow"
import { SeasonStory } from "@/features/scout/components/SeasonStory"
import { PRIMARY_ACTION } from "@/features/scout/components/SeasonStorySlide"
import { SeasonStoryStills } from "@/features/scout/components/SeasonStoryStills"
import { SeasonStoryStrip } from "@/features/scout/components/SeasonStoryStrip"
import { SeasonVideoButton } from "@/features/scout/components/SeasonVideoButton"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_STORY_TONE } from "@/features/scout/constants/season-story.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, titleText } from "@/features/scout/helpers/player-text"
import { prefersReducedMotion } from "@/features/scout/helpers/prefers-reduced-motion"
import {
  CAREER_CHART_YEARS,
  careerRecord,
  careerYearLabel,
  seasonGrowth,
  standingTop
} from "@/features/scout/helpers/season"
import type { Season, SeasonStanding } from "@/features/scout/helpers/season"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import { useCardDownload } from "@/features/scout/hooks/use-card-download"
import { useSeason } from "@/features/scout/hooks/use-season"
import { useSeasonVideo } from "@/features/scout/hooks/use-season-video"
import { seasonPackKey, useSeasonOpenedStore } from "@/features/scout/stores/season-opened.store"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Every season image shows the New Year face: it is the season's own card. */
const SEASON_FACE: CardOccasion = "new-year"

/** After a first opening, the story waits for the card to settle and the snow to pick up. */
const STORY_DELAY_MS = 900

/** Below this many quiet days in a row, a break isn't worth a line in the report. */
const MIN_BREAK_DAYS = 3

/** Flakes on screen normally and once the card has landed, and how long that flurry lasts. */
const LIGHT_FLAKES = 220
const FLURRY_FLAKES = 650
const FLURRY_MS = 6000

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

const shortMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

const monthName = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month, 1))
  )

export function SeasonPage({ username, year }: SeasonPageProps) {
  const { data } = useSeason(username, year)
  const { player, season } = data
  const lang = getLangParam()
  const { data: viewer } = useViewer()
  // The viewer arrives after the first paint; until then the report reads in the third person.
  const voice: Voice = viewer?.login.toLowerCase() === player.login.toLowerCase() ? "own" : "other"
  const {
    cardRef: storyImageRef,
    download: saveStoryImage,
    isDownloading: storyImageBusy
  } = useCardDownload(`gitscout-${player.login.toLowerCase()}-${season.year}-story`)
  const top = standingTop(data.standing)
  // The first screen's panel takes the card's rarity colour and the story's green, like the share image.
  const heroStyle = {
    "--tier": SEASON_SHARE_TIER[data.card.rarity],
    "--season-accent": SEASON_SHARE_ACCENT
  } as CSSProperties
  const slides = seasonStorySlides(data)
  const video = useSeasonVideo({
    login: player.login,
    year: season.year,
    tones: slides.map((slide) => SEASON_STORY_TONE[slide.kind])
  })
  const { stillsRef: videoStillsRef, capturing: videoCapturing, supported: videoSupported } = video
  // Light snow all the time; a flurry while the pack opens, then it settles back.
  const [flurry, setFlurry] = useState(false)
  useEffect(() => {
    if (!flurry) return
    const timer = window.setTimeout(() => setFlurry(false), FLURRY_MS)
    return () => window.clearTimeout(timer)
  }, [flurry])
  // The pack ceremony covers the page until the card has landed. The server always renders it, so a first
  // visit never shows the report before the pack; it lifts at once for reduced motion and for a pack
  // already opened in this browser.
  const packKey = seasonPackKey(player.login, season.year)
  const [ceremony, setCeremony] = useState<"on" | "off">("on")
  const [landed, setLanded] = useState(false)
  const [storyOpen, setStoryOpen] = useState(false)
  const [storyStart, setStoryStart] = useState(0)
  const [storyDue, setStoryDue] = useState(false)
  const playRef = useRef<HTMLButtonElement>(null)
  const reportRef = useRef<HTMLDetailsElement>(null)
  // Where focus goes once the page is interactive again: the story button, or the opened report.
  const focusNext = useRef<"play" | "report" | null>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const markOpened = useSeasonOpenedStore((state) => state.markOpened)

  useEffect(() => {
    const reduced = prefersReducedMotion()
    void Promise.resolve(useSeasonOpenedStore.persist.rehydrate()).then(() => {
      if (reduced || useSeasonOpenedStore.getState().opened[packKey]) setCeremony("off")
    })
  }, [packKey])

  // The page stays still under the ceremony, from the top, so the card's place is where it lands.
  useEffect(() => {
    if (ceremony !== "on") return
    window.scrollTo(0, 0)
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = previous
    }
  }, [ceremony])

  useEffect(() => {
    if (!storyDue) return
    const timer = window.setTimeout(() => {
      setStoryDue(false)
      setStoryStart(0)
      setStoryOpen(true)
    }, STORY_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [storyDue])

  // The page owns focus around the pack and the story: it moves once nothing covers the page any more.
  useEffect(() => {
    if (storyOpen || ceremony === "on" || !focusNext.current) return
    const next = focusNext.current
    focusNext.current = null
    if (next === "play") {
      playRef.current?.focus()
      return
    }
    const report = reportRef.current
    if (!report) return
    report.open = true
    report.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })
    report.querySelector("summary")?.focus({ preventScroll: true })
  }, [storyOpen, ceremony])

  const openStory = (index: number) => {
    setStoryStart(index)
    setStoryOpen(true)
  }

  const closeStory = (then: "play" | "report") => {
    focusNext.current = then
    setStoryOpen(false)
  }

  const closeCeremony = useCallback(
    (how: "landed" | "skipped") => {
      markOpened(packKey)
      setLanded(how === "landed")
      // The card is home: the snow picks up at once to celebrate it, and a first opening goes on to the
      // story a moment later; a skipped pack leaves the viewer on the story button.
      if (how === "landed") {
        setFlurry(true)
        setStoryDue(true)
      } else {
        focusNext.current = "play"
      }
      setCeremony("off")
    },
    [markOpened, packKey]
  )

  const reopen = () => {
    setLanded(false)
    setCeremony("on")
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:gap-6 sm:px-6"
    >
      <SeasonSnow count={flurry ? FLURRY_FLAKES : LIGHT_FLAKES} flurry={flurry} />
      {ceremony === "on" ? (
        <SeasonCeremony
          player={data.card}
          year={season.year}
          voice={voice}
          facts={ceremonyFacts(season, top, data.standing)}
          target={slotRef}
          onClose={closeCeremony}
        />
      ) : null}
      {storyOpen ? (
        <SeasonStory
          report={data}
          voice={voice}
          occasion={SEASON_FACE}
          initialIndex={storyStart}
          onClose={() => closeStory("play")}
          onOpenReport={() => closeStory("report")}
          onSaveStory={saveStoryImage}
          storyBusy={storyImageBusy}
          videoAction={
            videoSupported === false ? undefined : (
              <SeasonVideoButton video={video} variant="story" storyClassName={PRIMARY_ACTION} />
            )
          }
        />
      ) : null}
      {/* While the story is open the page under it is out of reach, for the keyboard and screen readers. */}
      <div inert={storyOpen} className="contents">
        <Link
          to="/{-$lang}/u/$username"
          params={{ lang, username: player.login }}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ms-2 w-fit ps-2"
          })}
        >
          <ArrowLeft aria-hidden />
          {m.season_back()}
        </Link>

        {/*
          The first screen: the card and, beside it on wide screens, a story-style panel with the title and
          the green "watch" button. Phones stack the title, the card and the buttons, so the card and the
          button fit before any scrolling. The numbers wait below, folded.
        */}
        <section
          inert={ceremony === "on"}
          style={heroStyle}
          className="grid grid-cols-1 gap-4 md:grid-cols-[20rem_1fr] md:grid-rows-[1fr_auto] md:gap-x-10 md:gap-y-0"
        >
          <div
            aria-hidden
            data-rarity={data.card.rarity}
            className="season-hero col-start-1 row-start-1 md:col-start-2 md:row-[1/3]"
          >
            <span className="season-hero-year">{season.year}</span>
          </div>
          <div className="relative col-start-1 row-start-1 flex flex-col gap-1.5 p-5 text-center md:col-start-2 md:self-end md:px-10 md:pt-10 md:pb-6 md:text-start">
            <p className="font-mono text-xs font-semibold tracking-widest text-(--season-accent) uppercase">
              {m.season_eyebrow()}
            </p>
            <h1 className="season-share-headline season-hero-title text-3xl text-balance text-white sm:text-4xl lg:text-5xl">
              {player.name}&nbsp;· {m.season_heading({ year: season.year })}
            </h1>
          </div>
          <SeasonCardPanel
            player={data.card}
            waiting={ceremony === "on"}
            arrived={landed}
            slotRef={slotRef}
            className="row-start-2 md:col-start-1 md:row-[1/3]"
          />
          {ceremony === "on" ? null : (
            <div className="relative row-start-3 mx-auto flex w-full max-w-80 flex-col gap-2 md:col-start-2 md:row-start-2 md:mx-0 md:max-w-md md:px-10 md:pb-10">
              <button
                ref={playRef}
                type="button"
                onClick={() => openStory(0)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--season-accent) px-6 font-bold text-black transition-transform duration-150 ease-out outline-none focus-visible:ring-4 focus-visible:ring-white/60 active:scale-[0.97] motion-reduce:transition-none"
              >
                <Play aria-hidden className="size-4 fill-current" />
                {m.season_story_play()}
              </button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={saveStoryImage}
                  disabled={storyImageBusy}
                >
                  <Download aria-hidden />
                  {m.season_story_save_story()}
                </Button>
                <SeasonVideoButton video={video} variant="page" />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-3 text-xs text-muted-foreground md:justify-start md:text-white/70">
                <span className="text-pretty">
                  {data.final
                    ? m.season_final()
                    : m.season_through({ date: dayMonth(season.through) })}
                </span>
                <button
                  type="button"
                  onClick={reopen}
                  className="inline-flex min-h-8 items-center gap-1 underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <RotateCcw aria-hidden className="size-3.5" />
                  {m.season_ceremony_reopen()}
                </button>
              </div>
            </div>
          )}
        </section>

        <SeasonStoryStrip
          report={data}
          slides={slides}
          voice={voice}
          occasion={SEASON_FACE}
          onOpen={openStory}
        />

        {/* Closed by default but drawn on the server, so the numbers are in the page for anyone who reads it. */}
        <details ref={reportRef} id="season-report" className="group w-full scroll-mt-6">
          <summary className="surface flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            {m.season_report_toggle()}
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="flex flex-col gap-6 pt-6">
            {top === null ? null : (
              <p className="text-sm">
                <span className="font-semibold">
                  {m.season_standing_value({ pct: top })} · {poolName(data.standing)}
                </span>{" "}
                <span className="text-muted-foreground">({m.season_standing_basis()})</span>
              </p>
            )}
            <SeasonStats season={season} />
            <FormChart season={season} />
            <CareerChart season={season} career={data.career} final={data.final} />
            <ScoutReport season={season} career={data.career} voice={voice} />
            <Rival report={data} voice={voice} />
            <SeasonShareSection
              card={data.card}
              season={season}
              standing={data.standing}
              final={data.final}
            />
          </div>
        </details>
      </div>

      {/* Off-screen copies the downloads capture: the story image, and the video's screens while it is made. */}
      <div aria-hidden inert className="pointer-events-none fixed top-0 -left-[10000px]">
        <SeasonShareImage
          ref={storyImageRef}
          card={data.card}
          season={season}
          career={data.career}
          ranking={data.ranking}
          language={player.positionBreakdown.languages[0] ?? null}
          occasion={SEASON_FACE}
        />
        {videoCapturing ? (
          <SeasonStoryStills
            ref={videoStillsRef}
            report={data}
            slides={slides}
            occasion={SEASON_FACE}
          />
        ) : null}
      </div>
    </main>
  )
}

function SeasonStats({ season }: { season: Season }) {
  const items = [
    {
      label: m.season_weeks(),
      value: `${season.activeWeeks}/${season.weeks.length}`,
      hint: m.season_weeks_hint()
    },
    { label: m.season_days(), value: number(season.activeDays), hint: m.season_days_hint() },
    {
      label: m.season_contributions(),
      value: number(season.contributions),
      hint: m.season_contributions_hint()
    },
    { label: m.season_streak(), value: number(season.longestStreak), hint: m.season_streak_hint() },
    // Most players review nothing; a zero tile only adds noise.
    ...(!season.reviews
      ? []
      : [
          {
            label: m.season_reviews(),
            value: number(season.reviews),
            hint: m.season_reviews_hint()
          }
        ])
  ]

  return (
    <section aria-labelledby="season-stats-heading" className="surface flex flex-col gap-4 p-4">
      <h2 id="season-stats-heading" className="text-sm font-medium">
        {m.season_stats_title()}
      </h2>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="font-mono text-2xl leading-tight font-semibold tabular-nums">
              {item.value}
            </dd>
            <dd className="text-xs text-muted-foreground">{item.hint}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function FormChart({ season }: { season: Season }) {
  const max = Math.max(0, ...season.weeks.map((week) => week.count))
  const peak = season.peakWeek

  return (
    <section aria-labelledby="season-form-heading" className="surface flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <h2 id="season-form-heading" className="text-sm font-medium">
          {m.season_form_title()}
        </h2>
        <p className="text-xs text-muted-foreground">{m.season_form_caption()}</p>
      </div>
      {max > 0 ? (
        <div
          role="img"
          aria-label={m.season_form_label({ weeks: season.weeks.length, max: number(max) })}
          className="flex h-28 items-end gap-px sm:gap-0.5"
        >
          {season.weeks.map((week) => (
            <span
              key={week.start}
              className={cn(
                "min-h-px flex-1 rounded-t-[2px]",
                week.start === peak?.start ? "bg-chart-home" : "bg-muted-foreground/35"
              )}
              style={{ height: `${(week.count / max) * 100}%` }}
            />
          ))}
        </div>
      ) : null}
      {max > 0 ? (
        // One label under the first week of each month; the row mirrors the bars' spacing.
        <div aria-hidden className="-mt-2 flex gap-px sm:gap-0.5">
          {season.weeks.map((week, index) => {
            const month = week.start.slice(5, 7)
            const starts = index === 0 || season.weeks[index - 1]?.start.slice(5, 7) !== month
            return (
              <span key={week.start} className="relative h-3.5 flex-1">
                {starts ? (
                  <span className="absolute start-0 font-mono text-[11px] whitespace-nowrap text-muted-foreground capitalize">
                    {shortMonth(week.start)}
                  </span>
                ) : null}
              </span>
            )
          })}
        </div>
      ) : null}
      <dl className="grid gap-4 sm:grid-cols-2">
        {peak ? (
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{m.season_best_week()}</dt>
            <dd className="text-sm font-medium">
              {m.season_best_week_value({ date: dayMonth(peak.start), count: number(peak.count) })}
            </dd>
          </div>
        ) : null}
        {season.bestMonth === null ? null : (
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{m.season_best_month()}</dt>
            <dd className="text-sm font-medium capitalize">
              {monthName(season.bestMonth, season.year)} ·{" "}
              {number(season.monthly[season.bestMonth] ?? 0)}
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}

function ScoutReport({
  season,
  career,
  voice
}: {
  season: Season
  career: SeasonReport["career"]
  voice: Voice
}) {
  const own = voice === "own"
  const record = careerRecord(career, season.year)
  // Weekend share in tenths reads better than a percentage, which needs a suffix that changes in Turkish.
  const weekendTenths = season.weekendShare === null ? null : Math.round(season.weekendShare * 10)
  // Only what the panels above don't already say.
  const lines = [
    record === null
      ? null
      : record.beaten
        ? m.season_report_record({
            year: record.previous.year,
            count: number(record.previous.total)
          })
        : (own ? m.season_report_record_held_own : m.season_report_record_held_other)({
            year: record.previous.year,
            count: number(record.previous.total)
          }),
    season.longestBreak >= MIN_BREAK_DAYS
      ? (own ? m.season_report_break_own : m.season_report_break_other)({
          days: season.longestBreak
        })
      : null,
    weekendTenths === null
      ? null
      : weekendTenths === 0
        ? (own ? m.season_report_weekend_none_own : m.season_report_weekend_none_other)()
        : (own ? m.season_report_weekend_own : m.season_report_weekend_other)({
            count: weekendTenths
          })
  ].filter((line) => line !== null)
  if (lines.length === 0) return null

  return (
    <section aria-labelledby="season-report-heading" className="surface flex flex-col gap-3 p-4">
      <h2 id="season-report-heading" className="text-sm font-medium">
        {m.season_report_title()}
      </h2>
      <ul className="flex flex-col gap-2 text-sm">
        {lines.map((line) => (
          <li key={line} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            {line}
          </li>
        ))}
      </ul>
    </section>
  )
}

function CareerChart({
  season,
  career,
  final
}: {
  season: Season
  career: SeasonReport["career"]
  final: boolean
}) {
  const years = career.slice(-CAREER_CHART_YEARS)
  if (years.length < 2) return null
  const change = seasonGrowth(season)
  // An unfinished year against a whole one only ever looks short, so a fall shows once the season closes.
  const growth = change !== null && (final || change > 0) ? change : null
  const max = Math.max(1, ...years.map((entry) => entry.total))
  const first = years[0]
  const last = years.at(-1)

  return (
    <section aria-labelledby="season-career-heading" className="surface flex flex-col gap-3 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="season-career-heading" className="text-sm font-medium">
            {m.season_career_title()}
          </h2>
          <p className="text-xs text-muted-foreground">
            {m.season_career_caption({ years: years.length })}
          </p>
        </div>
        {growth === null ? null : (
          <span
            className={cn(
              "shrink-0 font-mono text-sm font-semibold tabular-nums",
              growth > 0 && "text-chart-home"
            )}
          >
            {growth === 0
              ? m.season_compare_same()
              : growth > 0
                ? m.season_compare_up({ pct: growth })
                : m.season_compare_down({ pct: -growth })}
          </span>
        )}
      </div>
      <ol
        aria-label={m.season_career_label({
          from: first?.year ?? season.year,
          to: last?.year ?? season.year,
          max: number(max)
        })}
        className="flex h-36 items-end gap-1"
      >
        {years.map((entry) => {
          const current = entry.year === season.year
          return (
            <li key={entry.year} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1">
              <span className="flex w-full flex-1 flex-col justify-end">
                <span
                  className={cn(
                    "block min-h-px w-full rounded-t-[3px]",
                    current ? "bg-chart-home" : "bg-muted-foreground/35"
                  )}
                  style={{ height: `${(entry.total / max) * 100}%` }}
                />
              </span>
              <span
                className={cn(
                  "font-mono text-[11px] whitespace-nowrap tabular-nums",
                  current ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {careerYearLabel(entry.year, last?.year ?? season.year)}
              </span>
              <span className="sr-only">
                {entry.year}: {number(entry.total)}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function poolName(standing: SeasonStanding): string {
  const { pool } = standing
  switch (pool.scope) {
    case "country-position":
      return `${countryName(pool.country)} · ${pool.position}`
    case "country":
      return countryName(pool.country)
    case "position":
      return pool.position
    case "all":
      return m.season_pool_all()
  }
}

/** The season's headline numbers, counted up under the card once it turns over. */
function ceremonyFacts(
  season: Season,
  top: number | null,
  standing: SeasonStanding
): CeremonyFact[] {
  const plain = (value: number) => number(value)
  return [
    {
      label: m.season_weeks(),
      value: season.activeWeeks,
      format: (value) => `${value}/${season.weeks.length}`
    },
    { label: m.season_contributions(), value: season.contributions, format: plain },
    { label: m.season_streak(), value: season.longestStreak, format: plain },
    ...(top === null
      ? []
      : [
          {
            label: poolName(standing),
            value: top,
            format: (value: number) => m.season_standing_value({ pct: Math.max(1, value) })
          }
        ])
  ]
}

function Rival({ report, voice }: { report: SeasonReport; voice: Voice }) {
  const { rival, player } = report
  if (!rival) return null
  const lang = getLangParam()

  return (
    <section
      aria-labelledby="season-rival-heading"
      className="surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={avatarSrc(rival.avatarUrl, 48)}
          alt=""
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-full bg-muted"
        />
        <div className="flex min-w-0 flex-col">
          <h2 id="season-rival-heading" className="text-xs text-muted-foreground">
            {m.season_rival_title()}
          </h2>
          <span className="flex items-center gap-2">
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang, username: rival.login }}
              className="truncate font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {rival.name}
            </Link>
            <RarityChip ovr={rival.ovr} rarity={rival.rarity} size="sm" />
          </span>
          <span className="text-xs text-muted-foreground">
            {titleText(rival.title)} ·{" "}
            {voice === "own" ? m.season_rival_caption_own() : m.season_rival_caption_other()}
          </span>
        </div>
      </div>
      <Link
        to="/{-$lang}/vs/$left/$right"
        params={{ lang, left: player.login, right: rival.login }}
        className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}
      >
        <Swords aria-hidden />
        {m.season_rival_duel()}
      </Link>
    </section>
  )
}
