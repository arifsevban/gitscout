import type { ReactNode } from "react"

import { cn } from "cn"

export function SeasonStoryScreen({
  children,
  className,
  wide,
  flipped
}: {
  children: ReactNode
  className?: string
  wide: boolean
  /** On a landscape frame the visual takes the left and the words the right. */
  flipped?: boolean
}) {
  return (
    <div
      data-wide={wide || undefined}
      data-flipped={flipped || undefined}
      className={cn("season-story-screen relative flex h-full flex-col gap-4", className)}
    >
      {children}
    </div>
  )
}
