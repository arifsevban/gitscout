import { ArrowUpRight, Check, Sparkles } from "lucide-react"

import { archetypeNote, strongStatText } from "@/features/scout/helpers/player-text"
import type { StrongStat } from "@/features/scout/helpers/strong-stat"
import type { Archetype, Stat, StatKey } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ScoutNoteProps = {
  archetype: Archetype
  stats: Record<StatKey, Stat>
  /** A bronze or silver card's stat that plays in a higher tier; leads the note in that tier's colour. */
  strong?: StrongStat | null
}

/** Grafiğin sözlü özeti: güçlü yönler sayılarıyla, ardından tavsiyeler; toplam üç madde. */
export function ScoutNote({ archetype, stats, strong }: ScoutNoteProps) {
  const { strengths, growth } = archetypeNote(archetype, stats)
  if (!strong && strengths.length === 0 && growth.length === 0) return null

  return (
    <div className="flex min-w-0 flex-col gap-3 text-sm">
      <h2 className="shrink-0 text-sm font-medium">{m.archetype_note()}</h2>
      <ul className="flex flex-col gap-1.5">
        {strong ? (
          <li data-rarity={strong.rarity} className="flex items-start gap-2 font-medium">
            <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-(--frame-2)" />
            <span>
              {strongStatText(strong)}:{" "}
              <span className="font-mono tabular-nums">{strong.value}</span>
            </span>
          </li>
        ) : null}
        {strengths.map((text) => (
          <li key={text} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            {text}
          </li>
        ))}
        {growth.map((text) => (
          <li key={text} className="flex items-start gap-2 text-muted-foreground">
            <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  )
}
