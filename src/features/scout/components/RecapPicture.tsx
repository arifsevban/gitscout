import { RecapBentoStill } from "@/features/scout/components/RecapBentoStill"
import { RecapCardStill } from "@/features/scout/components/RecapCardStill"
import { RecapPosterStill } from "@/features/scout/components/RecapPosterStill"
import { RecapTerminalStill } from "@/features/scout/components/RecapTerminalStill"
import type { RecapStyle, RecapTheme } from "@/features/scout/constants/recap-theme.constants"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import type { SeasonReport } from "@/features/scout/types/season.types"

type RecapPictureProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  variant: RecapStyle
  theme: RecapTheme
}

/** One of the recap's four upright pictures, drawn at the story's 540×960 in the colour chosen for it. */
export function RecapPicture({ report, slides, variant, theme }: RecapPictureProps) {
  switch (variant) {
    case "bento":
      return <RecapBentoStill report={report} slides={slides} theme={theme} />
    case "showcase":
      return <RecapCardStill report={report} slides={slides} theme={theme} />
    case "terminal":
      return <RecapTerminalStill report={report} slides={slides} theme={theme} />
    case "poster":
      return <RecapPosterStill report={report} slides={slides} theme={theme} />
  }
}
