import { MiniPlayerCard } from "@/features/scout/components/MiniPlayerCard"
import type { RiserEntry } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** A riser's small card with its rating before and after the week, and the gain. */
export function RiserItem({ player, before, after }: RiserEntry) {
  return (
    <>
      <MiniPlayerCard player={player} />
      <span
        className="flex items-baseline justify-center gap-1.5 text-xs tabular-nums"
        aria-label={m.risers_change_label({ before, after })}
      >
        <span className="font-mono text-muted-foreground">
          {before} → {after}
        </span>
        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
          +{after - before}
        </span>
      </span>
    </>
  )
}
