import { SeasonStoryCareerSlide } from "@/features/scout/components/SeasonStoryCareerSlide"
import { SeasonStoryFinaleSlide } from "@/features/scout/components/SeasonStoryFinaleSlide"
import { SeasonStoryLanguagesSlide } from "@/features/scout/components/SeasonStoryLanguagesSlide"
import { SeasonStoryMentorsSlide } from "@/features/scout/components/SeasonStoryMentorsSlide"
import { SeasonStoryMonthSlide } from "@/features/scout/components/SeasonStoryMonthSlide"
import { SeasonStoryOpenSlide } from "@/features/scout/components/SeasonStoryOpenSlide"
import { SeasonStoryPlaceSlide } from "@/features/scout/components/SeasonStoryPlaceSlide"
import { SeasonStoryReposSlide } from "@/features/scout/components/SeasonStoryReposSlide"
import { SeasonStoryRhythmSlide } from "@/features/scout/components/SeasonStoryRhythmSlide"
import { SeasonStoryRivalSlide } from "@/features/scout/components/SeasonStoryRivalSlide"
import { SeasonStoryScoutSlide } from "@/features/scout/components/SeasonStoryScoutSlide"
import { SeasonStoryStartSlide } from "@/features/scout/components/SeasonStoryStartSlide"
import { SeasonStorySupportSlide } from "@/features/scout/components/SeasonStorySupportSlide"
import { SeasonStoryVolumeSlide } from "@/features/scout/components/SeasonStoryVolumeSlide"
import { SeasonStoryWeekdaySlide } from "@/features/scout/components/SeasonStoryWeekdaySlide"
import type {
  SeasonStoryKind,
  SeasonStorySlide as Slide
} from "@/features/scout/helpers/season-story"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonStoryActions } from "@/features/scout/types/season-story.types"
import type { SeasonReport } from "@/features/scout/types/season.types"

type SeasonStorySlideProps = {
  slide: Slide
  report: SeasonReport
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** The last screen's card scale, measured from the frame. */
  cardScale: number
  /** A landscape frame: the words on the left, the picture on the right. */
  wide?: boolean
  /**
   * The buttons of a live story. Without them the screen is drawn still, as a saved screen: final numbers,
   * no buttons or hints, and the season's address on the last screen.
   */
  actions?: SeasonStoryActions
}

/**
 * One full-frame screen of the season story. Each screen says one thing in large type, drawn from the card
 * or the season, with a small picture of the same data under it.
 */
export function SeasonStorySlide(props: SeasonStorySlideProps) {
  // On a landscape screen most screens keep their upright layout in a centred column, the title over the
  // content as on a phone, so every screen's title, text and picture sit in the same place and size.
  if (props.wide && COLUMN_ON_WIDE.has(props.slide.kind)) {
    return (
      <div className="season-story-column">
        <SlideBody {...props} wide={false} />
      </div>
    )
  }
  return <SlideBody {...props} />
}

/**
 * Screens drawn as an upright column on a landscape frame; only the opening keeps a layout of its own, its
 * dots and year filling the whole screen.
 */
const COLUMN_ON_WIDE: ReadonlySet<SeasonStoryKind> = new Set([
  "volume",
  "languages",
  "repos",
  "month",
  "weekday",
  "rhythm",
  "career",
  "place",
  "rival",
  "mentors",
  "scout",
  "start",
  "support",
  "finale"
])

function SlideBody({
  slide,
  report,
  voice,
  occasion,
  cardScale,
  wide = false,
  actions
}: SeasonStorySlideProps) {
  const still = !actions
  const own = voice === "own"

  switch (slide.kind) {
    case "open":
      return (
        <SeasonStoryOpenSlide
          report={report}
          own={own}
          still={still}
          wide={wide}
          onStart={actions?.start}
        />
      )
    case "volume":
      return <SeasonStoryVolumeSlide slide={slide} report={report} still={still} wide={wide} />
    case "month":
      return <SeasonStoryMonthSlide slide={slide} report={report} wide={wide} />
    case "weekday":
      return <SeasonStoryWeekdaySlide slide={slide} wide={wide} />
    case "rhythm":
      return <SeasonStoryRhythmSlide slide={slide} report={report} still={still} wide={wide} />
    case "career":
      return <SeasonStoryCareerSlide slide={slide} report={report} own={own} wide={wide} />
    case "languages":
      return <SeasonStoryLanguagesSlide slide={slide} own={own} wide={wide} />
    case "repos":
      return <SeasonStoryReposSlide slide={slide} own={own} />
    case "place":
      return <SeasonStoryPlaceSlide slide={slide} report={report} still={still} wide={wide} />
    case "rival":
      return (
        <SeasonStoryRivalSlide slide={slide} report={report} own={own} still={still} wide={wide} />
      )
    case "mentors":
      return <SeasonStoryMentorsSlide slide={slide} own={own} still={still} wide={wide} />
    case "start":
      return <SeasonStoryStartSlide slide={slide} still={still} />
    case "scout":
      return <SeasonStoryScoutSlide slide={slide} report={report} own={own} wide={wide} />
    case "support":
      return <SeasonStorySupportSlide report={report} still={still} />
    case "finale":
      return (
        <SeasonStoryFinaleSlide
          slide={slide}
          report={report}
          own={own}
          wide={wide}
          cardScale={cardScale}
          occasion={occasion}
          actions={actions}
        />
      )
  }
}
