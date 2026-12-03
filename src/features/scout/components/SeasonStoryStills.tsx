import type { Ref } from "react"

import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

type SeasonStoryStillsProps = {
  report: SeasonReport
  slides: readonly Slide[]
  occasion: CardOccasion | null
  /** The list of frames; each child is one screen, in order, for the video to capture. */
  ref: Ref<HTMLDivElement>
}

/**
 * Every story screen drawn at once for the video to capture frame by frame. They speak about the player by
 * name: the video is made to be watched by other people.
 */
export function SeasonStoryStills({ report, slides, occasion, ref }: SeasonStoryStillsProps) {
  return (
    <div ref={ref} className="flex flex-col">
      {slides.map((slide) => (
        <SeasonStoryStill
          key={slide.kind}
          report={report}
          slide={slide}
          voice="other"
          occasion={occasion}
        />
      ))}
    </div>
  )
}
