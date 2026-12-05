import type { ReactNode } from "react"

import { cn } from "cn"

import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { SEASON_SHARE_TIER } from "@/features/scout/constants/season-share.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import {
  monthName,
  summaryLabel,
  summaryValue,
  weekdayName
} from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SlideOf<TKind extends SeasonStorySlide["kind"]> = Extract<SeasonStorySlide, { kind: TKind }>

const SPARK = { width: 400, height: 120 }

/** Days in a week; the streak strip folds the year into columns of seven. */
const WEEK = 7

/**
 * The year in a few tiles on the site's own dark surfaces, lit in the colour of the person's card (gold, silver,
 * bronze), each with a small drawing of its own number: the weekly line under the total, the twelve months
 * and seven days with the best one lit, the streak picked out of the year's days, the flag behind the rank.
 * Values come from the story's screens and its summary, so the page, the story and the picture agree.
 */
export function RecapCoverTiles({
  report,
  slides
}: {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}) {
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const slide = <TKind extends SeasonStorySlide["kind"]>(kind: TKind) =>
    slides.find((item): item is SlideOf<TKind> => item.kind === kind)

  const year = report.season.year
  const contributions = fact("contributions")
  const month = fact("month")
  const monthSlide = slide("month")
  const weekday = fact("weekday")
  const weekdaySlide = slide("weekday")
  const streak = fact("streak")
  const rhythm = slide("rhythm")
  const place = fact("place")

  const small = [
    month && monthSlide ? (
      <Tile key="month" value={summaryValue(month, year)} label={summaryLabel(month)}>
        <Bars
          values={monthSlide.monthly}
          best={monthSlide.best}
          names={monthSlide.monthly.map((_, index) => monthName(index, year).charAt(0))}
        />
      </Tile>
    ) : null,
    weekday && weekdaySlide ? (
      <Tile key="weekday" value={summaryValue(weekday, year)} label={summaryLabel(weekday)}>
        <Bars
          values={weekdaySlide.weekdays}
          best={weekdaySlide.best}
          names={weekdaySlide.weekdays.map((_, index) => weekdayName(index, "short").charAt(0))}
        />
      </Tile>
    ) : null,
    place ? (
      <Tile
        key="place"
        value={summaryValue(place, year)}
        label={summaryLabel(place)}
        backdrop={place.country ? COUNTRY_FLAG_URLS[place.country] : undefined}
        aside={
          place.country ? (
            <img
              src={COUNTRY_FLAG_URLS[place.country]}
              alt={countryName(place.country)}
              width={30}
              height={20}
              className="h-5 w-auto rounded-xs ring-1 ring-white/20"
            />
          ) : null
        }
      />
    ) : null,
    streak && rhythm ? (
      <Tile key="streak" value={summaryValue(streak, year)} label={summaryLabel(streak)}>
        <StreakStrip daily={rhythm.daily} streak={rhythm.streak} />
      </Tile>
    ) : null
  ].filter((tile) => tile !== null)

  if (!contributions && small.length === 0) return null
  const spark = contributions ? sparklinePaths(contributions.weeks, SPARK) : null

  return (
    <dl
      aria-label={m.recap_cover_summary_label()}
      style={{ "--tier": SEASON_SHARE_TIER[report.card.rarity] }}
      className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {contributions ? (
        <Tile
          value={summaryValue(contributions, year)}
          label={summaryLabel(contributions)}
          lead
          className={cn("col-span-2", small.length > 0 && "sm:row-span-2")}
        >
          {spark ? (
            <svg
              aria-hidden
              viewBox={`0 0 ${SPARK.width} ${SPARK.height}`}
              preserveAspectRatio="none"
              className="h-24 w-full overflow-visible text-(--tier) sm:h-32"
            >
              <defs>
                <linearGradient id="recap-cover-spark" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="currentColor" stopOpacity={0.35} />
                  <stop offset="1" stopColor="currentColor" stopOpacity={0} />
                </linearGradient>
              </defs>
              <path d={spark.area} fill="url(#recap-cover-spark)" />
              <path
                d={spark.line}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : null}
        </Tile>
      ) : null}
      {small}
    </dl>
  )
}

type TileProps = {
  value: string
  label: string
  /** The year's total: larger, its drawing filling the space under it. */
  lead?: boolean
  /** A picture glowing faintly behind the tile, as the flag behind the story's rank screen. */
  backdrop?: string
  /** Beside the value, such as the rank's flag. */
  aside?: ReactNode
  className?: string
  children?: ReactNode
}

function Tile({ value, label, lead, backdrop, aside, className, children }: TileProps) {
  return (
    <div
      className={cn(
        "surface relative isolate flex min-h-36 flex-col justify-between gap-4 overflow-hidden p-4 sm:p-5",
        className
      )}
    >
      {/* The card's colour as a soft light in the corner; the backdrop, when there is one, takes its place. */}
      {backdrop ? (
        <span aria-hidden className="absolute inset-0 -z-10">
          <img
            src={backdrop}
            alt=""
            className="size-full scale-150 object-cover opacity-25 blur-2xl"
          />
        </span>
      ) : (
        <span
          aria-hidden
          className={cn(
            "absolute -end-10 -top-12 -z-10 rounded-full bg-(--tier) opacity-15 blur-3xl",
            lead ? "size-64" : "size-32"
          )}
        />
      )}
      {/* The value leads and the label sits under it; the drawing, when there is one, closes the tile. */}
      <div className="flex flex-col-reverse gap-1.5">
        <dt className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {label}
        </dt>
        <dd
          className={cn(
            "season-share-headline flex items-center gap-2 tabular-nums",
            lead ? "text-6xl sm:text-7xl" : "text-2xl min-[400px]:text-3xl"
          )}
        >
          {value}
          {aside}
        </dd>
      </div>
      {children}
    </div>
  )
}

/** Small bars for months or weekdays, the best one in the card's colour and the rest faint, letters under. */
function Bars({
  values,
  best,
  names
}: {
  values: readonly number[]
  best: number
  names: readonly string[]
}) {
  const max = Math.max(1, ...values)
  return (
    <div aria-hidden className="flex flex-col gap-1">
      <div className="flex h-9 items-end gap-0.5">
        {values.map((value, index) => (
          <span
            key={index}
            style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
            className={cn(
              "flex-1 rounded-[2px]",
              index === best ? "bg-(--tier)" : "bg-foreground/15"
            )}
          />
        ))}
      </div>
      <div className="flex gap-0.5 font-mono text-[9px] text-muted-foreground">
        {names.map((name, index) => (
          <span
            key={index}
            className={cn("flex-1 text-center", index === best && "font-semibold text-(--tier)")}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Where the longest run of days with a contribution sits in the year; the last one when two tie. */
function streakRange(daily: readonly number[], streak: number): [number, number] | null {
  if (streak <= 0) return null
  let run = 0
  let found: [number, number] | null = null
  daily.forEach((count, day) => {
    run = count > 0 ? run + 1 : 0
    if (run === streak) found = [day - streak + 1, day]
  })
  return found
}

/**
 * The year's days folded into weeks, a column each: days with a contribution faint, the longest streak lit
 * in the card's colour, so its length reads as a share of the year.
 */
function StreakStrip({ daily, streak }: { daily: readonly number[]; streak: number }) {
  const range = streakRange(daily, streak)
  const weeks = Math.ceil(daily.length / WEEK)
  return (
    <div
      aria-hidden
      style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      className="grid grid-flow-col grid-rows-7 gap-px"
    >
      {daily.map((count, day) => {
        const lit = range !== null && day >= range[0] && day <= range[1]
        return (
          <span
            key={day}
            className={cn(
              "aspect-square rounded-[1px]",
              lit ? "bg-(--tier)" : count > 0 ? "bg-foreground/20" : "bg-foreground/5"
            )}
          />
        )
      })}
    </div>
  )
}
