import type { CSSProperties, ReactNode } from "react"

import { CalendarDays, Flame, GitCommitHorizontal, Star } from "lucide-react"

import { CardTilt } from "@/features/scout/components/CardTilt"
import { BADGE_SIGNATURE } from "@/features/scout/constants/badge.constants"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import { summaryValue } from "@/features/scout/helpers/season-summary-text"
import type { Rarity } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type StatCardData = { key: string; value: string; label: string; icon: ReactNode }

/** A number with a word after it ("49 gün") splits so the number can lead; a word alone stays whole. */
const NUMBER_AND_UNIT = /^([\d.,\s]*\d)\s*(.*)$/u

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
  // Shorter labels than the story's: they sit on the card's nameplate band, under the number.
  const fromFact = (
    kind: SummaryFact["kind"],
    label: string,
    icon: ReactNode
  ): StatCardData | null => {
    const fact = facts.find((item) => item.kind === kind)
    return fact ? { key: kind, value: summaryValue(fact, year), label, icon } : null
  }

  const cards = [
    fromFact("contributions", m.season_summary_contributions(), <GitCommitHorizontal />),
    fromFact("streak", m.recap_cover_streak(), <Flame />),
    {
      key: "stars",
      value: number(report.player.career.stars),
      label: m.recap_cover_stars(),
      icon: <Star />
    },
    fromFact("month", m.recap_cover_month(), <CalendarDays />)
  ].filter((card) => card !== null)

  return (
    <ul
      aria-label={m.recap_cover_summary_label()}
      className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5"
    >
      {cards.map((card) => (
        <li key={card.key}>
          <CardTilt>
            <StatCard card={card} rarity={report.card.rarity} year={year} />
          </CardTilt>
        </li>
      ))}
    </ul>
  )
}

/** Widest a value is set, as large as the player card's rating; shorter values stop here. */
const VALUE_MAX_REM = 4.5

/**
 * Type size from the face's own width (a container query), so any value fills the card without running past
 * it: a mono figure is about 0.58em wide at this tracking, the face is 100cqw, and a unit beside the number
 * is set smaller, so its letters count for less.
 */
function valueStyle(main: string, unit: string): CSSProperties {
  const ems = (main.length + unit.length * 0.45) * 0.58
  return { fontSize: `min(${VALUE_MAX_REM}rem, calc(100cqw / ${ems.toFixed(2)}))` }
}

/**
 * One number as a card from the person's own deck: the same metal frame, face, dot texture and finish as their
 * player card, the number set like the card's rating, and the label on the nameplate band at the foot.
 */
function StatCard({ card, rarity, year }: { card: StatCardData; rarity: Rarity; year: number }) {
  const [, figure, unit] = NUMBER_AND_UNIT.exec(card.value) ?? []
  const main = figure ?? card.value

  return (
    <div
      data-rarity={rarity}
      className="scout-card relative flex aspect-4/5 w-full flex-col overflow-hidden rounded-[22px] p-1.5"
    >
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[22px]"
      />
      <div className="scout-card-inner relative flex min-h-0 flex-1 flex-col rounded-[16px] px-3.5 pt-3.5 pb-3 sm:px-4 sm:pt-4">
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[16px]"
        />
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[16px]"
        />
        {/* The stat's mark, large and faint behind the number, like a watermark on the face. */}
        <span
          aria-hidden
          className="scout-card-accent pointer-events-none absolute -end-5 -bottom-4 opacity-[0.09] [&_svg]:size-32 [&_svg]:stroke-[1.5]"
        >
          {card.icon}
        </span>

        <div aria-hidden className="relative flex items-center justify-between">
          <span className="scout-card-chip grid size-7 place-items-center rounded-full [&_svg]:size-3.5">
            {card.icon}
          </span>
          <span className="scout-card-muted text-[11px] font-semibold tracking-widest tabular-nums">
            {year}
          </span>
        </div>

        <p className="@container relative flex flex-1 items-center justify-center">
          <span className="flex items-baseline gap-1">
            <span
              style={valueStyle(main, unit ?? "")}
              className="scout-card-accent leading-none font-bold tracking-tighter tabular-nums"
            >
              {main}
            </span>
            {unit ? <span className="text-sm font-semibold sm:text-base">{unit}</span> : null}
          </span>
        </p>

        <div aria-hidden className="scout-card-rule relative w-full border-t" />
        <div className="relative flex items-center justify-between gap-2 pt-2.5 text-[10px] sm:text-[11px]">
          <p className="truncate font-semibold tracking-widest uppercase">{card.label}</p>
          <span
            aria-hidden
            className="scout-card-muted hidden shrink-0 font-semibold tracking-wide min-[400px]:inline sm:hidden lg:inline"
          >
            {BADGE_SIGNATURE}
          </span>
        </div>
        {/* Light that follows the pointer, as on the showcase cards. */}
        <div
          aria-hidden
          className="scout-card-glare pointer-events-none absolute inset-0 rounded-[16px]"
        />
      </div>
    </div>
  )
}
