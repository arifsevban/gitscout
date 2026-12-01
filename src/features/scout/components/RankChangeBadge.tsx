import { ArrowDown, ArrowUp, Minus, Sparkles } from "lucide-react"
import { cn } from "cn"

import { number } from "@/features/scout/helpers/player-text"
import type { RankChange } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const PILL =
  "inline-flex h-6 min-w-12 items-center justify-center gap-0.5 rounded-full px-1.5 align-middle text-xs font-semibold"

type RankChangeBadgeProps = {
  /** Places moved, up is positive; missing while it loads and when there is no earlier ranking. */
  change: RankChange | undefined
}

/** How many places someone moved in the ranking since last week: an arrow and a number, never color alone. */
export function RankChangeBadge({ change }: RankChangeBadgeProps) {
  // Same size while loading, so turning the column on doesn't shift the rows.
  if (change === undefined) return <span aria-hidden className={PILL} />
  if (change === "new") {
    return (
      <span title={m.change_new_label()} className={cn(PILL, "font-sans text-muted-foreground")}>
        <Sparkles aria-hidden className="size-3" />
        {m.change_new()}
      </span>
    )
  }
  if (change === 0) {
    return (
      <span title={m.change_same()} className={cn(PILL, "text-muted-foreground/60")}>
        <Minus aria-hidden className="size-3.5" />
        <span className="sr-only">{m.change_same()}</span>
      </span>
    )
  }
  const up = change > 0
  const count = number(Math.abs(change))
  const label = up ? m.change_up({ count }) : m.change_down({ count })
  const Arrow = up ? ArrowUp : ArrowDown
  return (
    <span
      title={label}
      className={cn(PILL, up ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive")}
    >
      <Arrow aria-hidden className="size-3.5" strokeWidth={2.5} />
      <span aria-hidden>{count}</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}
