import type { ReactNode, Ref } from "react"

import { cn } from "cn"

import { SnowyCard } from "@/features/scout/components/SnowyCard"
import type { ListPlayer } from "@/features/scout/types/player.types"

type SeasonCardPanelProps = {
  player: ListPlayer
  /** While the pack is being opened: the card's place is kept, empty, for it to fly into. */
  waiting: boolean
  /** The card has just flown in: the glow fades in and the snow drops onto it. */
  arrived: boolean
  /** The card's place on the page, measured by the ceremony. */
  slotRef: Ref<HTMLDivElement>
  /** The season's actions under the card; hidden while the card's place waits for it. */
  children: ReactNode
  className?: string
}

/** The season card on the page and the actions under it. */
export function SeasonCardPanel({
  player,
  waiting,
  arrived,
  slotRef,
  children,
  className
}: SeasonCardPanelProps) {
  return (
    <div className={cn("flex w-full flex-col items-center gap-4", className)}>
      <div
        ref={slotRef}
        className={cn(
          "season-card-slot flex h-120 w-80 max-w-full justify-center",
          waiting && "invisible"
        )}
      >
        {waiting ? null : <SnowyCard player={player} reveal={arrived} />}
      </div>
      {waiting ? null : children}
    </div>
  )
}
