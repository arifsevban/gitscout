import { statShort } from "@/features/scout/helpers/player-text"
import type { StatKey } from "@/features/scout/types/player.types"

/** The stat's three-letter code on a small gold card, like the stats on a player card. */
export function AboutStatCode({ statKey }: { statKey: StatKey }) {
  return (
    <span
      aria-hidden
      data-rarity="gold"
      className="scout-card inline-flex shrink-0 rounded-md p-0.5"
    >
      <span className="scout-card-inner flex h-7 min-w-10 items-center justify-center rounded-[5px] px-1.5 font-mono text-xs font-bold text-(--card-ink)!">
        {statShort(statKey)}
      </span>
    </span>
  )
}
