import { RarityChip } from "@/features/scout/components/RarityChip"
import { strongStatText } from "@/features/scout/helpers/player-text"
import { strongStat } from "@/features/scout/helpers/strong-stat"
import type { ScoredPlayer } from "@/features/scout/types/player.types"

type StrongStatNoteProps = Pick<ScoredPlayer, "stats" | "rarity">

/** A bronze or silver card's best side: the stat that plays in a higher tier, as a tiny card of that tier. */
export function StrongStatNote({ stats, rarity }: StrongStatNoteProps) {
  const strong = strongStat(stats, rarity)
  if (!strong) return null

  return (
    <div className="surface flex w-full max-w-80 items-center gap-3 px-3 py-2 text-sm">
      <span aria-hidden className="flex">
        <RarityChip ovr={strong.value} rarity={strong.rarity} />
      </span>
      <p className="font-medium">
        {strongStatText(strong)}
        <span className="sr-only">: {strong.value}</span>
      </p>
    </div>
  )
}
