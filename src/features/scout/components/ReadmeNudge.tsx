import { FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import { ReadmeBadgeContent } from "@/features/scout/components/ReadmeBadgeSection"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/**
 * Right after a new card's reveal: an offer to put it in the GitHub profile README. Asked as a question,
 * since anyone can create anyone's card.
 */
export function ReadmeNudge({ player }: { player: ListPlayer }) {
  return (
    <Dialog>
      <div className="surface readme-nudge flex w-full max-w-80 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{m.readme_nudge_title()}</p>
          <p className="text-xs text-pretty text-muted-foreground">{m.readme_nudge_hint()}</p>
        </div>
        <DialogTrigger render={<Button size="sm" variant="outline" className="w-full" />}>
          <FileText aria-hidden />
          {m.readme_nudge_action()}
        </DialogTrigger>
      </div>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{m.readme_badge()}</DialogTitle>
          <DialogDescription>{m.readme_badge_hint()}</DialogDescription>
        </DialogHeader>
        <ReadmeBadgeContent player={player} />
      </DialogContent>
    </Dialog>
  )
}
