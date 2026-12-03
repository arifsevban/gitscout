import { useEffect, useRef, useState } from "react"

import { seasonStorySlideTitle } from "@/features/scout/components/SeasonStorySlide"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { SEASON_VIDEO_FRAME } from "@/features/scout/helpers/season-video"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** A preview's width on the page; its height follows the story's 9:16. */
const THUMB_WIDTH = 112
const THUMB_SCALE = THUMB_WIDTH / SEASON_VIDEO_FRAME.width
const THUMB_HEIGHT = Math.round(SEASON_VIDEO_FRAME.height * THUMB_SCALE)

type SeasonStoryStripProps = {
  report: SeasonReport
  slides: readonly Slide[]
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** Opens the story at this screen. */
  onOpen: (index: number) => void
}

/**
 * The story's screens as small previews, each opening the story where it is. They are the real screens
 * scaled down, still and without counting, and they are drawn only once the row comes into view.
 */
export function SeasonStoryStrip({
  report,
  slides,
  voice,
  occasion,
  onOpen
}: SeasonStoryStripProps) {
  const rowRef = useRef<HTMLOListElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setShown(true)
        observer.disconnect()
      },
      { rootMargin: "200px" }
    )
    observer.observe(row)
    return () => observer.disconnect()
  }, [])

  return (
    <ol
      ref={rowRef}
      aria-label={m.season_strip_label()}
      // Phones scroll the row sideways; wider screens fit all eight.
      className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 md:justify-between"
    >
      {slides.map((slide, index) => (
        <li key={slide.kind} className="shrink-0 snap-start">
          <button
            type="button"
            onClick={() => onOpen(index)}
            aria-label={m.season_strip_open({
              current: index + 1,
              title: seasonStorySlideTitle(slide, report, voice)
            })}
            style={{ width: THUMB_WIDTH, height: THUMB_HEIGHT }}
            className="relative block overflow-hidden rounded-xl bg-muted ring-1 ring-border transition-transform duration-150 ease-out outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none"
          >
            {shown ? (
              <span
                aria-hidden
                inert
                className="pointer-events-none absolute top-0 left-0 origin-top-left"
                style={{ transform: `scale(${THUMB_SCALE})` }}
              >
                <SeasonStoryStill report={report} slide={slide} voice={voice} occasion={occasion} />
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ol>
  )
}
