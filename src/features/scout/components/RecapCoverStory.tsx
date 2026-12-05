import { Download, LoaderCircle, Share2, TriangleAlert } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"

import { Button } from "@/components/ui/button"
import { RecapBentoStill } from "@/features/scout/components/RecapBentoStill"
import { RecapCoverStill } from "@/features/scout/components/RecapCoverStill"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import { useStoryScreen } from "@/features/scout/hooks/use-story-screen"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type RecapCoverStoryProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  /** `card`: the story's own last screen around the player card; `bento`: the numbers alone, no card. */
  variant: "card" | "bento"
}

/**
 * One upright story picture of the recap, drawn on the page at the story's 540×960 and scaled to its column,
 * with its save button. Saving captures that same drawing in the browser, as the story does, so the server
 * draws nothing for it.
 */
export function RecapCoverStory({ report, slides, variant }: RecapCoverStoryProps) {
  const index = slides.findIndex((slide) => slide.kind === "finale")
  const finale = slides[index]
  const { capturing, failed, shareReady, stillRef, save, share } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: index,
    onSaved: () =>
      trackRecapEventOnce(
        report.season.year,
        { name: "recap_image_downloaded", login: report.card.login, image: "summary" },
        `cover:${variant}`
      )
  })

  if (!finale) return null
  const busy = capturing !== null

  return (
    <figure className="flex w-full flex-col items-center gap-3">
      <RecapCoverStill
        frame={STORY_FRAME}
        stillRef={stillRef}
        label={m.recap_cover_story_alt({ name: report.card.name, year: report.season.year })}
      >
        {variant === "bento" ? (
          <RecapBentoStill report={report} slides={slides} />
        ) : (
          <SeasonStoryStill report={report} slide={finale} voice="other" occasion={null} />
        )}
      </RecapCoverStill>
      {/* Phones that share files get the sheet on a second tap: making the file outlasts the first one. */}
      {shareReady ? (
        <Button size="lg" className="w-full" onClick={() => void share()}>
          <Share2 aria-hidden />
          {m.season_story_share_screen()}
        </Button>
      ) : (
        <Button
          size="lg"
          variant="outline"
          className="w-full"
          disabled={busy}
          aria-busy={busy}
          onClick={() => void save(index, "finale")}
        >
          {busy ? (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          ) : failed ? (
            <TriangleAlert aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {busy
            ? m.season_story_save_screen_busy()
            : failed
              ? m.season_story_save_screen_failed()
              : m.recap_cover_download_story()}
        </Button>
      )}
    </figure>
  )
}
