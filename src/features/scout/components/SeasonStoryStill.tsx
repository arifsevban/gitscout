import type { CSSProperties } from "react"

import { SeasonStoryBrand } from "@/features/scout/components/SeasonStoryBrand"
import { SeasonStorySlide } from "@/features/scout/components/SeasonStorySlide"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_STORY_TONE } from "@/features/scout/constants/season-story.constants"
import { STORY_STILL_FINALE_CHROME, storyCardScale } from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { storyScreenColor } from "@/features/scout/helpers/season-story-color"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

const CARD_SCALE = storyCardScale(STORY_FRAME, STORY_STILL_FINALE_CHROME)

type SeasonStoryStillProps = {
  report: SeasonReport
  slide: Slide
  voice: "own" | "other"
  occasion: CardOccasion | null
}

/**
 * One story screen at its own size (540×960), still and in its final state: no entrance, no counting, no
 * buttons. A saved screen captures it; the recap link's landing page shows the showcase one scaled down. The progress bars are
 * left as an empty row.
 */
export function SeasonStoryStill({ report, slide, voice, occasion }: SeasonStoryStillProps) {
  const screenColor = storyScreenColor(slide, report)
  const style: CSSProperties = {
    width: STORY_FRAME.width,
    height: STORY_FRAME.height,
    "--tier": SEASON_SHARE_TIER[report.card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    "--screen": screenColor.color,
    ...(screenColor.second ? { "--screen-2": screenColor.second } : {})
  }

  return (
    <div
      data-rarity={report.card.rarity}
      data-tone={screenColor.tone ?? SEASON_STORY_TONE[slide.kind]}
      data-ink={screenColor.ink}
      style={style}
      className="season-share season-story-frame season-story-still relative flex flex-col overflow-hidden"
    >
      {screenColor.backdrop ? (
        <div
          aria-hidden
          style={{ backgroundImage: `url(${screenColor.backdrop})` }}
          className="season-story-backdrop"
        />
      ) : null}
      <div className="relative z-10 flex flex-col gap-3 px-3 pt-3">
        <div className="h-[3px]" />
        <SeasonStoryBrand login={report.card.login} year={report.season.year} />
      </div>
      <div className="[container-type:size] relative min-h-0 flex-1 overflow-clip px-6 pt-6 pb-8">
        <SeasonStorySlide
          slide={slide}
          report={report}
          voice={voice}
          occasion={occasion}
          cardScale={CARD_SCALE}
        />
      </div>
    </div>
  )
}
