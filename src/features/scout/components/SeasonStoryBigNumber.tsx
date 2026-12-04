import type { ReactNode } from "react"

import { cn } from "cn"

import { storyFigureSize } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"

/** As large as the frame allows: a short number fills the width, a long one shrinks to fit. */
export function SeasonStoryBigNumber({
  children,
  index,
  text,
  className
}: {
  children: ReactNode
  index: number
  /** The number as printed, which sets its size. */
  text: string
  className?: string
}) {
  return (
    <p
      style={{ ...step(index), fontSize: `min(${storyFigureSize(text)}cqw, 15rem)` }}
      className={cn("season-share-headline -mb-2 whitespace-nowrap tabular-nums", className)}
    >
      {children}
    </p>
  )
}
