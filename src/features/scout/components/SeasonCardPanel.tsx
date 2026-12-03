import { cn } from "cn"

import { SnowyCard } from "@/features/scout/components/SnowyCard"
import type { ListPlayer } from "@/features/scout/types/player.types"

type SeasonCardPanelProps = {
  player: ListPlayer
  className?: string
}

/** The recap's card on the page: the New Year face with its glow and snow. */
export function SeasonCardPanel({ player, className }: SeasonCardPanelProps) {
  return (
    <div className={cn("flex w-full flex-col items-center", className)}>
      <div className="season-card-slot flex h-120 w-80 max-w-full justify-center">
        <SnowyCard player={player} />
      </div>
    </div>
  )
}
