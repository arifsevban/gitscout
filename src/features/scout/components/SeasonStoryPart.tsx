import type { ReactNode } from "react"

import { cn } from "cn"

/**
 * A part of a screen. On a portrait frame it steps aside and its children sit in the screen's one column,
 * in the order written; on a landscape frame the lead and the tail stack on the left, the visual fills the
 * right. A lead `alone` takes the whole width.
 */
export function SeasonStoryPart({
  children,
  kind,
  alone,
  className
}: {
  children: ReactNode
  kind: "lead" | "visual" | "tail"
  alone?: boolean
  className?: string
}) {
  return (
    <div
      data-part={kind}
      data-alone={alone || undefined}
      className={cn("season-story-part", className)}
    >
      {children}
    </div>
  )
}
