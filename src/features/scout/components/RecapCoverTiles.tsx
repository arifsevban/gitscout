import type { ReactNode } from "react"

import { CalendarDays, Flame, GitCommitHorizontal, Star } from "lucide-react"

import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import { summaryValue } from "@/features/scout/helpers/season-summary-text"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type TileData = { key: string; value: string; label: string; icon: ReactNode }

/**
 * The year in four numbers: contributions, the longest streak, the card's stars and the best month. The year's
 * values come from the story's summary lines, so the page, the story and the picture agree. Stars are the
 * card's career total (the person's own repos plus their credited share of organisation repos).
 */
export function RecapCoverTiles({
  report,
  slides
}: {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}) {
  const year = report.season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  // Shorter labels than the story's: a tile has room for a word or two under its number.
  const fromFact = (kind: SummaryFact["kind"], label: string, icon: ReactNode): TileData | null => {
    const fact = facts.find((item) => item.kind === kind)
    return fact ? { key: kind, value: summaryValue(fact, year), label, icon } : null
  }

  const tiles = [
    fromFact("contributions", m.season_summary_contributions(), <GitCommitHorizontal />),
    fromFact("streak", m.recap_cover_streak(), <Flame />),
    {
      key: "stars",
      value: number(report.player.career.stars),
      label: m.recap_cover_stars(),
      icon: <Star />
    },
    fromFact("month", m.recap_cover_month(), <CalendarDays />)
  ].filter((tile) => tile !== null)

  return (
    <dl
      aria-label={m.recap_cover_summary_label()}
      className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {tiles.map((tile) => (
        <div
          key={tile.key}
          className="surface relative isolate flex flex-col-reverse gap-1 overflow-hidden px-4 pt-5 pb-4 text-center"
        >
          {/* The card's colour as a soft light over the top edge, as on the story's frames. */}
          <span
            aria-hidden
            className="absolute inset-x-6 -top-10 -z-10 h-16 rounded-full bg-(--tier) opacity-20 blur-2xl"
          />
          <dt className="flex items-center justify-center gap-1.5 font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase [&_svg]:size-3.5 [&_svg]:text-(--tier)">
            <span aria-hidden className="contents">
              {tile.icon}
            </span>
            {tile.label}
          </dt>
          <dd className="season-share-headline text-3xl tabular-nums sm:text-4xl">{tile.value}</dd>
        </div>
      ))}
    </dl>
  )
}
