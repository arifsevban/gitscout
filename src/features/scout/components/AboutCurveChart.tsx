import { DISPLAY_CURVE, RARITY_THRESHOLDS } from "@/features/scout/constants/scoring.constants"
import { toExactDisplayScore } from "@/features/scout/helpers/compute-stats"
import { rarityRawThresholds } from "@/features/scout/helpers/display-curve"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { RATING_CEILING, RATING_FLOOR } from "@/features/scout/helpers/shown-rarity-range"
import type { Rarity } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const WIDTH = 560
const HEIGHT = 270
const PAD = { left: 34, right: 10, top: 10, bottom: 34 }
const Y_MAX = 100

const x = (raw: number) => PAD.left + (raw / 100) * (WIDTH - PAD.left - PAD.right)
const y = (rating: number) =>
  PAD.top + ((Y_MAX - rating) / (Y_MAX - RATING_FLOOR)) * (HEIGHT - PAD.top - PAD.bottom)

/** Rating bands of each rarity, bottom to top; a tier starts half a point early because ratings round. */
function bands(): { rarity: Rarity; from: number; to: number }[] {
  const ordered = [...RARITY_THRESHOLDS].reverse()
  return ordered.map((threshold, index) => ({
    rarity: threshold.rarity,
    from: Math.max(threshold.min - 0.5, RATING_FLOOR),
    to: (ordered[index + 1]?.min ?? Y_MAX + 0.5) - 0.5
  }))
}

const decimal = (value: number) =>
  new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(value)

const X_TICKS = [0, 20, 40, 60, 80, 100]

/**
 * The display curve: raw score (the weighted total) along the bottom, the rating on the card up the side,
 * with each rarity as a band and the raw score where it begins marked. A text list repeats the thresholds.
 */
export function AboutCurveChart() {
  const points = DISPLAY_CURVE.map(([raw, rating]) => `${x(raw)},${y(rating)}`).join(" ")
  const thresholds = rarityRawThresholds()
  const yTicks = [
    RATING_FLOOR,
    ...RARITY_THRESHOLDS.map((t) => t.min)
      .filter((min) => min > 0)
      .reverse(),
    RATING_CEILING
  ]

  return (
    <figure className="surface flex flex-col gap-2 p-3 sm:p-4">
      <figcaption className="text-sm font-medium text-balance">{m.about_curve_title()}</figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full text-muted-foreground select-none"
        aria-hidden
      >
        {bands().map((band) => (
          <g key={band.rarity} data-rarity={band.rarity}>
            <rect
              x={PAD.left}
              width={WIDTH - PAD.left - PAD.right}
              y={y(band.to)}
              height={y(band.from) - y(band.to)}
              style={{ fill: "var(--frame-2)", opacity: 0.16 }}
            />
            <text
              x={WIDTH - PAD.right - 6}
              y={y(band.from) - 6}
              textAnchor="end"
              className="fill-current"
              fontSize="11"
            >
              {rarityLabel(band.rarity)}
            </text>
          </g>
        ))}
        {yTicks.map((tick) => (
          <text
            key={tick}
            x={PAD.left - 6}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize="11"
            className="fill-current font-mono"
          >
            {tick}
          </text>
        ))}
        {X_TICKS.map((tick) => (
          <text
            key={tick}
            x={x(tick)}
            y={HEIGHT - PAD.bottom + 14}
            textAnchor="middle"
            fontSize="11"
            className="fill-current font-mono"
          >
            {tick}
          </text>
        ))}
        {thresholds.map(({ rarity, raw }) => (
          <line
            key={rarity}
            x1={x(raw)}
            x2={x(raw)}
            y1={y(RATING_FLOOR)}
            y2={y(toExactDisplayScore(raw))}
            stroke="currentColor"
            strokeDasharray="3 3"
            strokeOpacity="0.6"
          />
        ))}
        <polyline
          points={points}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {thresholds.map(({ rarity, raw }) => (
          <circle
            key={rarity}
            cx={x(raw)}
            cy={y(toExactDisplayScore(raw))}
            r="3.5"
            fill="var(--background)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
        ))}
        <text
          x={PAD.left + (WIDTH - PAD.left - PAD.right) / 2}
          y={HEIGHT - 4}
          textAnchor="middle"
          fontSize="11"
          className="fill-current"
        >
          {m.about_curve_axis_raw()}
        </text>
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {[...thresholds].reverse().map(({ rarity, raw }) => (
          <li key={rarity}>
            {m.about_curve_threshold({ rarity: rarityLabel(rarity), raw: decimal(raw) })}
          </li>
        ))}
      </ul>
    </figure>
  )
}
