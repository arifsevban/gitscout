import "@fontsource-variable/bricolage-grotesque/index.css"

import { useEffect, useRef, useState } from "react"

import { Download, LoaderCircle, Share2, TriangleAlert } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"

import { Button } from "@/components/ui/button"
import { SeasonStoryStill } from "@/features/scout/components/SeasonStoryStill"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import { useStoryScreen } from "@/features/scout/hooks/use-story-screen"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type RecapCoverStoryProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The story's last screen, upright, beside the landscape picture: the phone summary as it is saved from the
 * story, drawn still at its own 540×960 and scaled to the column. Saving captures that same still in the
 * browser, as the story does, so the server draws nothing new for it.
 */
export function RecapCoverStory({ report, slides }: RecapCoverStoryProps) {
  const index = slides.findIndex((slide) => slide.kind === "finale")
  const finale = slides[index]
  const frameRef = useRef<HTMLDivElement>(null)
  // Unknown until the column is measured; the still stays hidden until then rather than drawn at a wrong size.
  const [scale, setScale] = useState<number | null>(null)
  const { capturing, failed, shareReady, stillRef, save, share } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: index,
    onSaved: () =>
      trackRecapEventOnce(
        report.season.year,
        { name: "recap_image_downloaded", login: report.card.login, image: "summary" },
        "cover:story"
      )
  })

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / STORY_FRAME.width)
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  if (!finale) return null
  const busy = capturing !== null

  return (
    <figure className="flex w-full flex-col items-center gap-3">
      <div
        ref={frameRef}
        role="img"
        aria-label={m.recap_cover_story_alt({ name: report.card.name, year: report.season.year })}
        className="relative aspect-9/16 w-full overflow-hidden rounded-2xl bg-neutral-950 shadow-2xl ring-1 ring-border"
      >
        {/* The still is also what a save captures: the scale sits on this wrapper, never on the screen itself. */}
        <div
          ref={stillRef}
          aria-hidden
          inert
          style={{
            transform: `scale(${scale ?? 1})`,
            opacity: scale === null ? 0 : 1
          }}
          className="pointer-events-none absolute top-0 left-0 origin-top-left"
        >
          <SeasonStoryStill report={report} slide={finale} voice="other" occasion={null} />
        </div>
      </div>
      <figcaption className="font-mono text-[10px] text-muted-foreground sm:text-xs">
        {m.recap_cover_story_meta()}
      </figcaption>
      {/* Phones that share files get the sheet on a second tap: making the file outlasts the first one. */}
      {shareReady ? (
        <Button size="lg" className="w-full" onClick={() => void share()}>
          <Share2 aria-hidden />
          <span className="max-sm:sr-only">{m.season_story_share_screen()}</span>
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
          {/* Three sit in a row on a phone too, where only the icon fits. */}
          <span className="max-sm:sr-only">
            {busy
              ? m.season_story_save_screen_busy()
              : failed
                ? m.season_story_save_screen_failed()
                : m.recap_cover_download_story()}
          </span>
        </Button>
      )}
    </figure>
  )
}
