import { useEffect, useRef } from "react"
import type { Ref } from "react"

import { Play, RotateCcw } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { SeasonDownloadDialog } from "@/features/scout/components/SeasonDownloadDialog"
import type { SeasonDownload, SeasonFaces } from "@/features/scout/components/SeasonDownloadDialog"
import { SnowyCard } from "@/features/scout/components/SnowyCard"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type SeasonCardPanelProps = {
  player: ListPlayer
  /** While the pack is being opened: the card's place is kept, empty, for it to fly into. */
  waiting: boolean
  /** The card has just flown in: the glow fades in and the snow drops onto it. */
  arrived: boolean
  /** Move keyboard focus to the download button, as the ceremony's dialog closes. */
  focusDownload: boolean
  /** The card's place on the page, measured by the ceremony. */
  slotRef: Ref<HTMLDivElement>
  /** The card and the share images, offered in one dialog. */
  downloads: SeasonDownload[]
  /** The card face the share images show, picked in the same dialog. */
  faces: SeasonFaces
  onReopen: () => void
  /** Opens the season as a full-screen story. */
  onPlayStory: () => void
  /** The story button, which takes focus back when the story closes. */
  playRef: Ref<HTMLButtonElement>
}

/** The season card on the page, with one dialog for its downloads and a way to open the pack again. */
export function SeasonCardPanel({
  player,
  waiting,
  arrived,
  focusDownload,
  slotRef,
  downloads,
  faces,
  onReopen,
  onPlayStory,
  playRef
}: SeasonCardPanelProps) {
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
        {waiting ? null : <SnowyCard player={player} reveal={arrived} />}
      </div>
      {waiting ? null : (
        <div className="grid w-full max-w-80 grid-cols-2 gap-2">
          <Button ref={playRef} size="lg" className="col-span-2 w-full" onClick={onPlayStory}>
            <Play aria-hidden />
            {m.season_story_play()}
          </Button>
          <SeasonDownloadDialog triggerRef={menuRef} faces={faces} downloads={downloads} />
          <Button variant="outline" size="sm" className="w-full" onClick={onReopen}>
            <RotateCcw aria-hidden />
            {m.season_ceremony_reopen()}
          </Button>
        </div>
      )}
    </div>
  )
}
