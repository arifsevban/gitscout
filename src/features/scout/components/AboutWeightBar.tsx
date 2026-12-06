import { STAT_ORDER, STAT_WEIGHTS } from "@/features/scout/constants/scoring.constants"
import { percent, statLabel, statShort } from "@/features/scout/helpers/player-text"
import * as m from "@/paraglide/messages.js"

/**
 * The six weights as one bar: each stat's width is its share of the rating. Every segment carries its code
 * and share as text, so nothing relies on colour; the full names are in the list for screen readers.
 */
export function AboutWeightBar() {
  return (
    <figure className="flex flex-col gap-1.5">
      <figcaption className="text-xs text-muted-foreground">{m.about_weights_caption()}</figcaption>
      <ul className="flex h-11 overflow-hidden rounded-lg">
        {STAT_ORDER.map((key, index) => (
          <li
            key={key}
            data-rarity="gold"
            // Alternating gold tones keep neighbouring segments apart, like the stats on a gold card.
            style={{
              width: `${STAT_WEIGHTS[key] * 100}%`,
              background: index % 2 === 0 ? "var(--bg-1)" : "var(--bg-2)"
            }}
            className="flex min-w-0 flex-col items-center justify-center text-(--card-ink) select-none"
          >
            <span className="sr-only">
              {statLabel(key)}: {percent(STAT_WEIGHTS[key] * 100)}
            </span>
            <span aria-hidden className="font-mono text-[11px] leading-tight font-semibold">
              {statShort(key)}
            </span>
            <span aria-hidden className="font-mono text-[11px] leading-tight opacity-75">
              {percent(STAT_WEIGHTS[key] * 100)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
