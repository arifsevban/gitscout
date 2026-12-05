import type { CSSProperties, ReactNode } from "react"

import { CalendarDays, Flame, GitCommitHorizontal, Star } from "lucide-react"

import { CardTilt } from "@/features/scout/components/CardTilt"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import { capitalize, monthName } from "@/features/scout/helpers/season-summary-text"
import type { Rarity } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type StatCardData = { key: string; value: string; label: string; icon: ReactNode }

/** A number with a word after it ("49 gün") splits so the number can lead; a word alone stays whole. */
const NUMBER_AND_UNIT = /^([\d.,\s]*\d)\s*(.*)$/u

/**
 * The year in four numbers on small cards: contributions, the longest streak, the card's stars
 * and the best month. The year's values come from the story's summary lines, so the page, the story and the
 * picture agree. Stars are the card's career total (the person's own repos plus their credited share of
 * organisation repos).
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
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")

  // Shorter labels than the story's: they sit on the card's nameplate band, under the number.
  const cards: StatCardData[] = [
    contributions && {
      key: "contributions",
      value: number(contributions.value),
      label: m.season_summary_contributions(),
      icon: <GitCommitHorizontal />
    },
    streak && {
      key: "streak",
      value: m.recap_cover_days({ days: number(streak.value) }),
      label: m.recap_cover_streak(),
      icon: <Flame />
    },
    {
      key: "stars",
      value: number(report.player.career.stars),
      label: m.recap_cover_stars(),
      icon: <Star />
    },
    month && {
      key: "month",
      value: capitalize(monthName(month.month, year)),
      label: m.recap_cover_month(),
      icon: <CalendarDays />
    }
  ].filter((card) => card !== undefined)

  return (
    <ul
      aria-label={m.recap_cover_summary_label()}
      className="mx-auto grid w-full max-w-sm grid-cols-2 gap-3 sm:max-w-3xl sm:grid-cols-4 sm:gap-4"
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
const VALUE_MAX_REM = 3.75

/**
 * Type size from the space the face leaves for it (a size container query), so any value fills the card without
 * running past it: a mono figure is about 0.58em wide at this tracking, a unit beside the number is set smaller
 * so its letters count for less, and the height caps short values on a landscape card.
 */
function valueStyle(main: string, unit: string): CSSProperties {
  const ems = (main.length + unit.length * 0.45) * 0.58
  return {
    fontSize: `min(${VALUE_MAX_REM}rem, calc(100cqw / ${ems.toFixed(2)}), 90cqh)`
  }
}

/**
 * One number as a landscape card from the person's own deck: the same metal frame, face, dot texture and finish
 * as their player card, the label and year along the top, and the number set like the card's rating below.
 */
function StatCard({ card, rarity, year }: { card: StatCardData; rarity: Rarity; year: number }) {
  const [, figure, unit] = NUMBER_AND_UNIT.exec(card.value) ?? []
  const main = figure ?? card.value

  return (
    <div
      data-rarity={rarity}
      className="scout-card relative flex aspect-4/3 w-full flex-col overflow-hidden rounded-[18px] p-1.5"
    >
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[18px]"
      />
      <div className="scout-card-inner relative flex min-h-0 flex-1 flex-col rounded-[12px] px-3 pt-3 pb-2.5">
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[12px]"
        />
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[12px]"
        />
        {/* The stat's mark, large and faint behind the number, like a watermark on the face. */}
        <span
          aria-hidden
          className="scout-card-accent pointer-events-none absolute -end-5 -bottom-4 opacity-[0.09] [&_svg]:size-24 [&_svg]:stroke-[1.5]"
        >
          {card.icon}
        </span>

        <div className="relative flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold tracking-widest uppercase">
            <span
              aria-hidden
              className="scout-card-chip grid size-6 shrink-0 place-items-center rounded-full [&_svg]:size-3"
            >
              {card.icon}
            </span>
            <span className="truncate">{card.label}</span>
          </p>
          <span
            aria-hidden
            className="scout-card-muted shrink-0 text-[10px] font-semibold tracking-widest tabular-nums"
          >
            {year}
          </span>
        </div>

        <p
          style={{ containerType: "size" }}
          className="relative flex min-h-0 flex-1 items-center justify-center"
        >
          <span
            style={valueStyle(main, unit ?? "")}
            className="scout-card-accent leading-none font-bold tracking-tighter tabular-nums"
          >
            {main}
            {/* The suffix scales with the number and sits on its baseline, a step back from it. */}
            {unit ? (
              <span className="ms-[0.18em] text-[0.42em] tracking-normal">{unit}</span>
            ) : null}
          </span>
        </p>

        {/* Light that follows the pointer, as on the showcase cards. */}
        <div
          aria-hidden
          className="scout-card-glare pointer-events-none absolute inset-0 rounded-[12px]"
        />
      </div>
    </div>
  )
}
