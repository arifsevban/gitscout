import type { CSSProperties } from "react"

import { SeasonStoryMark, SeasonStoryYear } from "@/features/scout/components/SeasonStoryBrand"
import { SeasonStorySlide } from "@/features/scout/components/SeasonStorySlide"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { SEASON_STORY_TONE } from "@/features/scout/constants/season-story.constants"
import {
  STORY_STILL_FINALE_CHROME,
  STORY_WIDE_CARD_SHARE,
  STORY_WIDE_FINALE_CHROME,
  storyCardScale
} from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { storyScreenColor } from "@/features/scout/helpers/season-story-color"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

type SeasonStoryStillProps = {
  report: SeasonReport
  slide: Slide
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** The screen's size; upright 540×960 when missing, a wider one lays the screen out landscape. */
  frame?: { width: number; height: number }
}

/**
 * One story screen at its own size (540×960, or a landscape frame), still and in its final state: no entrance, no counting, no
 * buttons. A saved screen captures it; the recap's cover shows it scaled down. The season sits at the top right
 * and the brand at the foot.
 */
export function SeasonStoryStill({
  report,
  slide,
  voice,
  occasion,
  frame = STORY_FRAME
}: SeasonStoryStillProps) {
  const screenColor = storyScreenColor(slide, report)
  // As in the live story: a frame wider than tall lays the screen out landscape, the card on its own half.
  const wide = frame.width > frame.height
  const cardScale = wide
    ? storyCardScale(
        { width: frame.width * STORY_WIDE_CARD_SHARE, height: frame.height },
        STORY_WIDE_FINALE_CHROME
      )
    : storyCardScale(frame, STORY_STILL_FINALE_CHROME)
  const style: CSSProperties = {
    width: frame.width,
    height: frame.height,
    "--tier": SEASON_SHARE_TIER[report.card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    "--screen": screenColor.color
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
      {/* The season at the top right, the brand at the foot: the player's name is already in the picture. */}
      <div className="relative z-10 flex px-6 pt-5">
        <SeasonStoryYear year={report.season.year} />
      </div>
      <div className="[container-type:size] relative min-h-0 flex-1 overflow-clip px-6 pt-4 pb-4">
        <SeasonStorySlide
          slide={slide}
          report={report}
          voice={voice}
          occasion={occasion}
          cardScale={cardScale}
          wide={wide}
        />
      </div>
      <div className="relative z-10 flex px-6 pb-5">
        <SeasonStoryMark />
      </div>
    </div>
  )
}
