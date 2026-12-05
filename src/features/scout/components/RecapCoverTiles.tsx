import { cn } from "cn"

import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import { storyScreenColor } from "@/features/scout/helpers/season-story-color"
import { summaryLabel, summaryValue } from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** The summary lines shown as tiles, each with the story screen it comes from; lists stay in the picture. */
const TILE_SCREENS = {
  contributions: "volume",
  month: "month",
  weekday: "weekday",
  streak: "rhythm",
  place: "place"
} as const satisfies Partial<Record<SummaryFact["kind"], SeasonStorySlide["kind"]>>

type TileKind = keyof typeof TILE_SCREENS

/**
 * The order on the page: the total first, then the small tiles row by row. An autumn month and the streak
 * are both orange, so they sit across a diagonal rather than side by side or stacked.
 */
const TILE_ORDER: readonly TileKind[] = ["contributions", "month", "weekday", "place", "streak"]

type Tile = { fact: Extract<SummaryFact, { kind: TileKind }>; slide: SeasonStorySlide }

const SPARK = { width: 320, height: 96 }

function isTileFact(fact: SummaryFact): fact is Tile["fact"] {
  return fact.kind in TILE_SCREENS
}

/** The tiles in the page's order, each paired with its screen for the colour; a missing screen drops its tile. */
function tilesOf(slides: readonly SeasonStorySlide[]): Tile[] {
  const finale = slides.find((slide) => slide.kind === "finale")
  return (finale?.facts ?? [])
    .filter(isTileFact)
    .flatMap((fact) => {
      const slide = slides.find((item) => item.kind === TILE_SCREENS[fact.kind])
      return slide ? [{ fact, slide }] : []
    })
    .sort((a, b) => TILE_ORDER.indexOf(a.fact.kind) - TILE_ORDER.indexOf(b.fact.kind))
}

/**
 * The year in a few tiles, each in the colour of its own story screen (the contribution green, the best
 * month's season, the streak's orange, the flag behind the rank), so the page reads as the story's cover.
 * The year's total leads, larger, with its weekly line.
 */
export function RecapCoverTiles({
  report,
  slides
}: {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}) {
  const tiles = tilesOf(slides)
  if (tiles.length === 0) return null
  const lead = tiles[0]?.fact.kind === "contributions" ? tiles[0] : undefined
  const rest = lead ? tiles.slice(1) : tiles

  return (
    <dl
      aria-label={m.recap_cover_summary_label()}
      className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {lead ? (
        <TileBox
          tile={lead}
          report={report}
          className={cn("col-span-2 min-h-44", rest.length > 0 && "sm:row-span-2")}
        />
      ) : null}
      {rest.map((tile) => (
        <TileBox key={tile.fact.kind} tile={tile} report={report} />
      ))}
    </dl>
  )
}

function TileBox({
  tile,
  report,
  className
}: {
  tile: Tile
  report: SeasonReport
  className?: string
}) {
  const { fact } = tile
  const color = storyScreenColor(tile.slide, report)
  const big = fact.kind === "contributions"
  const spark = fact.kind === "contributions" ? sparklinePaths(fact.weeks, SPARK) : null
  const flag = fact.kind === "place" && fact.country ? fact.country : null

  return (
    <div
      style={{ "--tile": color.color }}
      className={cn(
        "relative isolate flex min-h-32 flex-col justify-between gap-4 overflow-hidden rounded-3xl bg-(--tile) p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_14px_30px_-22px_var(--tile)]",
        color.ink === "light" ? "text-white" : "text-neutral-950",
        className
      )}
    >
      {flag ? (
        // The flag fills the tile, blurred and darkened, as behind the story's rank screen.
        <span aria-hidden className="absolute inset-0 -z-10 bg-neutral-950">
          <img
            src={COUNTRY_FLAG_URLS[flag]}
            alt=""
            className="size-full scale-150 object-cover opacity-70 blur-xl"
          />
          <span className="absolute inset-0 bg-black/30" />
        </span>
      ) : null}
      {spark ? (
        <svg
          aria-hidden
          viewBox={`0 0 ${SPARK.width} ${SPARK.height}`}
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 -z-10 h-1/2 w-full opacity-30"
        >
          <path d={spark.area} fill="currentColor" opacity={0.35} />
          <path d={spark.line} fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
      ) : null}
      <dt className="font-mono text-[11px] font-medium tracking-wider uppercase opacity-75">
        {summaryLabel(fact)}
      </dt>
      <dd
        className={cn(
          "season-share-headline flex items-center gap-2 tabular-nums",
          big ? "text-5xl sm:text-6xl" : "text-xl min-[400px]:text-2xl sm:text-3xl"
        )}
      >
        {summaryValue(fact, report.season.year)}
        {flag ? (
          <img
            src={COUNTRY_FLAG_URLS[flag]}
            alt={countryName(flag)}
            width={30}
            height={20}
            className="h-5 w-auto rounded-xs ring-1 ring-white/40"
          />
        ) : null}
      </dd>
    </div>
  )
}
