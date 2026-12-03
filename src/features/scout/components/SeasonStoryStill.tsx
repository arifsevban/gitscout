import type { CSSProperties } from "react"

import { SeasonStoryBrand } from "@/features/scout/components/SeasonStoryBrand"
import { SeasonStorySlide } from "@/features/scout/components/SeasonStorySlide"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_STORY_TONE } from "@/features/scout/constants/season-story.constants"
import { STORY_CARD_CHROME, storyCardScale } from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { SEASON_VIDEO_FRAME } from "@/features/scout/helpers/season-video"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

/** The still finale has no buttons, only the address under the card. */
const STILL_FINALE_CHROME = STORY_CARD_CHROME + 40

const CARD_SCALE = {
  card: storyCardScale(SEASON_VIDEO_FRAME, STORY_CARD_CHROME),
  finale: storyCardScale(SEASON_VIDEO_FRAME, STILL_FINALE_CHROME)
}

type SeasonStoryStillProps = {
  report: SeasonReport
  slide: Slide
  voice: "own" | "other"
  occasion: CardOccasion | null
}

/**
 * One story screen at its own size (540×960), still and in its final state: no entrance, no counting, no
 * buttons. The video captures it; the season page shows it scaled down as a preview. The progress bars are
 * left as an empty row.
 */
export function SeasonStoryStill({ report, slide, voice, occasion }: SeasonStoryStillProps) {
  const style = {
    width: SEASON_VIDEO_FRAME.width,
    height: SEASON_VIDEO_FRAME.height,
    "--tier": SEASON_SHARE_TIER[report.card.rarity],
    "--accent": SEASON_SHARE_ACCENT
  } as CSSProperties

  return (
    <div
      data-rarity={report.card.rarity}
      data-tone={SEASON_STORY_TONE[slide.kind]}
      style={style}
      className="season-share season-story-frame season-story-still relative flex flex-col overflow-hidden"
    >
      <div className="relative z-10 flex flex-col gap-3 px-3 pt-3">
        <div className="h-[3px]" />
        <SeasonStoryBrand login={report.card.login} year={report.season.year} />
      </div>
      <div className="[container-type:size] relative min-h-0 flex-1 px-6 pt-6 pb-8">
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
