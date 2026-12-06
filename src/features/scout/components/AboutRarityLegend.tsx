import { RarityChip } from "@/features/scout/components/RarityChip"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { shownRarityRange } from "@/features/scout/helpers/shown-rarity-range"
import { RARITIES } from "@/features/scout/schemas/leaderboard-search.schema"
import * as m from "@/paraglide/messages.js"

/** The About page's rarity legend: each tier in its own colour with the ratings it covers. */
export function AboutRarityLegend() {
  return (
    // Not selectable: dragging across the copy would otherwise paint the coloured chips with the selection.
    <ul className="flex flex-wrap gap-2 select-none">
      {RARITIES.map((rarity) => (
        <li key={rarity} className="surface flex items-center gap-2.5 py-1.5 ps-1.5 pe-3 text-sm">
          <span aria-hidden className="flex">
            <RarityChip ovr={0} rarity={rarity} label={shownRarityRange(rarity)} />
          </span>
          <span className="sr-only">
            {m.about_rarity({ rarity: rarityLabel(rarity), range: shownRarityRange(rarity) })}
          </span>
          <span aria-hidden>{rarityLabel(rarity)}</span>
        </li>
      ))}
    </ul>
  )
}
