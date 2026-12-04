import type { ReactNode } from "react"

export type SeasonStoryActions = {
  /** The share button that leads the finale. */
  share: ReactNode
}

/**
 * How a piece of a story screen arrives, so screens don't all rise from below the same way: from the left
 * or right with a spring, tipping down, dropping in and bouncing, slamming down from large, zooming out of a
 * blur, or uncovered from below. "none" keeps a wrapper still while its children move on their own.
 */
export type StoryEnter = "left" | "right" | "flip" | "drop" | "slam" | "zoom" | "reveal" | "none"
