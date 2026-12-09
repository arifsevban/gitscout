import { cn } from "cn"

import { ReadmeBadgeContent } from "@/features/scout/components/ReadmeBadgeContent"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ReadmeBadgeSectionProps = {
  player: ListPlayer
  /** Anchor for links that scroll to the section, such as the profile page's Share menu. */
  id?: string
  className?: string
}

/**
 * The profile page's README badge section: two ways to add the badge, the AI prompt or the code, in three
 * sizes (mini strip, medium and full card), each previewed on the spot without waiting for the server.
 */
export function ReadmeBadgeSection({ player, id, className }: ReadmeBadgeSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby="readme-heading"
      className={cn("surface flex flex-col gap-4 p-4", className)}
    >
      <div className="flex flex-col gap-1">
        <h2 id="readme-heading" className="text-lg font-semibold text-balance">
          {m.readme_badge()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.readme_badge_hint()}</p>
      </div>
      <ReadmeBadgeContent player={player} />
    </section>
  )
}
