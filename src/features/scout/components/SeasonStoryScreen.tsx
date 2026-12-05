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
      // Its own layer, so a background row (`-z-10`) sits behind the chart yet in front of the frame.
      className={cn("season-story-screen relative isolate flex h-full flex-col gap-4", className)}
    >
      {children}
    </div>
  )
}
