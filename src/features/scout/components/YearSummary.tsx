import { useState } from "react"
import type { PointerEvent } from "react"

import { number } from "@/features/scout/helpers/player-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import type { ScoredPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type YearSummaryProps = {
  year: ScoredPlayer["year"]
}

/**
 * Son bir yılın ham sayıları. Commit, aktif gün ve seri kıyas kartında zaten var;
 * burada yalnızca orada olmayanlar kalır.
 */
export function YearSummary({ year }: YearSummaryProps) {
  const items = [
    { label: m.year_prs(), value: number(year.prs) },
    { label: m.year_reviews(), value: number(year.reviews) },
    { label: m.year_issues(), value: number(year.issues) }
  ]

  return (
    <section
      className="flex flex-col gap-3 border-t pt-4 lg:shrink-0 lg:self-stretch lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0"
      aria-labelledby="year-heading"
    >
      <h2 id="year-heading" className="text-sm font-medium">
        {m.year_title()}
      </h2>
      <dl className="grid grid-cols-3 gap-x-6">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="font-mono text-2xl leading-tight font-semibold tabular-nums">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {year.weeklyTotals ? <WeeklyLine totals={year.weeklyTotals} /> : null}
    </section>
  )
}

const WIDTH = 320
const HEIGHT = 80

/**
 * The year's weekly contributions as a line, like the leaderboard's trend column, filling the block's free
 * height. Drawn on a square-root scale so one record week doesn't flatten the rest; hovering a week gives its real
 * count.
 */
function WeeklyLine({ totals }: { totals: number[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const max = Math.max(0, ...totals)
  const paths = sparklinePaths(totals, { width: WIDTH, height: HEIGHT, transform: Math.sqrt })
  // A quiet year still gets its baseline, like the leaderboard's trend column, so the block isn't empty.
  if (!paths) {
    return (
      <div
        role="img"
        aria-label={m.year_weekly_empty()}
        className="mt-auto flex min-h-16 flex-1 items-end"
      >
        <span aria-hidden className="h-0.5 w-full rounded-full bg-muted-foreground/40" />
      </div>
    )
  }

  const last = totals.length - 1
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    setHovered(Math.round(ratio * last))
  }
  const point =
    hovered === null
      ? null
      : {
          left: (hovered / last) * 100,
          // Same scale as the line: the series' own peak fills the height.
          bottom: (Math.sqrt(totals[hovered] ?? 0) / Math.sqrt(max)) * 100,
          weeksAgo: last - hovered,
          count: totals[hovered] ?? 0
        }

  return (
    <div className="mt-auto flex min-h-16 flex-1 flex-col">
      <div
        role="img"
        aria-label={m.year_weekly_label({ weeks: totals.length, max: number(max) })}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHovered(null)}
        className="relative min-h-10 w-full flex-1 touch-none"
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          <path d={paths.area} className="fill-chart-home/15" />
          <path
            d={paths.line}
            className="fill-none stroke-chart-home"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {point ? (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-chart-home ring-2 ring-background"
              style={{ left: `${point.left}%`, bottom: `${point.bottom}%` }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full mb-2 -translate-x-1/2 rounded-md bg-popover px-2 py-1 font-mono text-xs whitespace-nowrap text-popover-foreground tabular-nums shadow-md ring-1 ring-foreground/10"
              style={{ left: `clamp(3rem, ${point.left}%, calc(100% - 3rem))` }}
            >
              {point.weeksAgo === 0
                ? m.year_week_this({ count: number(point.count) })
                : m.year_week_ago({ weeks: point.weeksAgo, count: number(point.count) })}
            </span>
          </>
        ) : null}
      </div>
    </div>
  )
}
