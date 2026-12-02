import { useEffect, useRef } from "react"
import type { Ref } from "react"

import { CreditCard, RotateCcw } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { SeasonDownloadDialog } from "@/features/scout/components/SeasonDownloadDialog"
import type { SeasonDownload, SeasonFaces } from "@/features/scout/components/SeasonDownloadDialog"
import { SnowyCard } from "@/features/scout/components/SnowyCard"
import { useCardDownload } from "@/features/scout/hooks/use-card-download"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** The card's own size in CSS pixels, for its preview in the download dialog. */
const CARD_WIDTH = 320
const CARD_HEIGHT = 480

type SeasonCardPanelProps = {
  player: ListPlayer
  year: number
  /** While the pack is being opened: the card's place is kept, empty, for it to fly into. */
  waiting: boolean
  /** The card has just flown in: the glow fades in and the snow drops onto it. */
  arrived: boolean
  /** Move keyboard focus to the download button, as the ceremony's dialog closes. */
  focusDownload: boolean
  /** The card's place on the page, measured by the ceremony. */
  slotRef: Ref<HTMLDivElement>
  /** The share images, offered in the same dialog as the card. */
  downloads: SeasonDownload[]
  /** The card face the share images show, picked in the same dialog. */
  faces: SeasonFaces
  onReopen: () => void
}

/** The season card on the page, with one dialog for its downloads and a way to open the pack again. */
export function SeasonCardPanel({
  player,
  year,
  waiting,
  arrived,
  focusDownload,
  slotRef,
  downloads,
  faces,
  onReopen
}: SeasonCardPanelProps) {
  const { cardRef, download, isDownloading } = useCardDownload(`gitscout-${player.login}-${year}`)
  const menuRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!waiting && focusDownload) menuRef.current?.focus()
  }, [waiting, focusDownload])

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        ref={slotRef}
        className={cn("flex h-120 w-80 max-w-full justify-center", waiting && "invisible")}
      >
        {waiting ? null : <SnowyCard player={player} ref={cardRef} reveal={arrived} />}
      </div>
      {waiting ? null : (
        <div className="grid w-full max-w-80 grid-cols-2 gap-2">
          <SeasonDownloadDialog
            triggerRef={menuRef}
            faces={faces}
            downloads={[
              {
                id: "card",
                label: m.season_download_card(),
                icon: CreditCard,
                width: CARD_WIDTH,
                height: CARD_HEIGHT,
                preview: <PlayerCard player={player} occasion="new-year" />,
                onSelect: download,
                busy: isDownloading
              },
              ...downloads
            ]}
          />
          <Button variant="outline" size="sm" className="w-full" onClick={onReopen}>
            <RotateCcw aria-hidden />
            {m.season_ceremony_reopen()}
          </Button>
        </div>
      )}
    </div>
  )
}
