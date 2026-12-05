import { useState } from "react"

import { Download, LoaderCircle, TriangleAlert } from "lucide-react"

import { trackRecapEventOnce } from "@/lib/analytics"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { RecapBentoStill } from "@/features/scout/components/RecapBentoStill"
import { RecapCardStill } from "@/features/scout/components/RecapCardStill"
import { RecapCoverStill } from "@/features/scout/components/RecapCoverStill"
import { FRAMED_SIZES, RecapFramedStill } from "@/features/scout/components/RecapFramedStill"
import type { FramedFormat } from "@/features/scout/components/RecapFramedStill"
import { RecapPosterStill } from "@/features/scout/components/RecapPosterStill"
import { RecapTerminalStill } from "@/features/scout/components/RecapTerminalStill"
import {
  RECAP_DEFAULT_THEMES,
  RECAP_THEMES
} from "@/features/scout/constants/recap-theme.constants"
import type { RecapStyle, RecapTheme } from "@/features/scout/constants/recap-theme.constants"
import { SEASON_SHARE_TIER } from "@/features/scout/constants/season-share.constants"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide } from "@/features/scout/helpers/season-story"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import { useStoryScreen } from "@/features/scout/hooks/use-story-screen"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type RecapCoverStoryProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  /** Which of the four pictures: the player card up front, the poster, the terminal or the bento. */
  variant: RecapStyle
  /** The upright story, or the same picture set in a square or 4:3 frame. */
  format?: "story" | FramedFormat
}

/**
 * One upright story picture of the recap, drawn on the page at the story's 540×960 and scaled to its column,
 * with its save button. Saving captures that same drawing in the browser, as the story does, so the server
 * draws nothing for it.
 */
export function RecapCoverStory({
  report,
  slides,
  variant,
  format = "story"
}: RecapCoverStoryProps) {
  const index = slides.findIndex((slide) => slide.kind === "finale")
  const finale = slides[index]
  const { capturing, failed, stillRef, save } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: index,
    onSaved: () =>
      trackRecapEventOnce(
        report.season.year,
        { name: "recap_image_downloaded", login: report.card.login, image: "summary" },
        `cover:${variant}`
      ),
    // A button that says "Download" downloads; a share sheet on a second tap is not what anyone expects.
    shareOnPhones: false,
    fileName: format === "story" ? undefined : `${variant}-${format}`
  })

  const themes: readonly RecapTheme[] = RECAP_THEMES[variant]
  const [theme, setTheme] = useState<RecapTheme>(RECAP_DEFAULT_THEMES[variant])
  const rarity = rarityLabel(report.card.rarity)

  if (!finale) return null
  const busy = capturing !== null
  const story = format === "story"
  const status = busy ? "busy" : failed ? "failed" : "idle"
  const picture =
    variant === "bento" ? (
      <RecapBentoStill report={report} slides={slides} theme={theme} />
    ) : variant === "showcase" ? (
      <RecapCardStill report={report} slides={slides} theme={theme} />
    ) : variant === "terminal" ? (
      <RecapTerminalStill report={report} slides={slides} theme={theme} />
    ) : (
      <RecapPosterStill report={report} slides={slides} theme={theme} />
    )

  return (
    <figure className="flex w-full flex-col gap-3">
      <RecapCoverStill
        frame={format === "story" ? STORY_FRAME : FRAMED_SIZES[format]}
        stillRef={stillRef}
        label={m.recap_cover_story_alt({ name: report.card.name, year: report.season.year })}
      >
        {format === "story" ? (
          picture
        ) : (
          <RecapFramedStill
            format={format}
            login={report.card.login}
            year={report.season.year}
            accent={theme.accent ?? SEASON_SHARE_TIER[report.card.rarity]}
          >
            {picture}
          </RecapFramedStill>
        )}
      </RecapCoverStill>
      {/*
        Under an upright story the name, colours and download stack centred in its narrow column; under the
        wider square and 4:3 pictures they share one row, the name and colours left and the download right.
      */}
      <div
        className={cn(
          "flex w-full gap-3 pt-1",
          story ? "flex-col items-center" : "items-center justify-between"
        )}
      >
        {/* The picture's name over its colour choices. */}
        <div className={cn("flex min-w-0 flex-col gap-2.5", story && "items-center")}>
          <figcaption className="max-w-full truncate font-mono text-sm font-semibold">
            {STYLE_LABELS[variant]()}
            <span className="text-muted-foreground"> · {themeLabel(theme, rarity)}</span>
          </figcaption>
          <div role="group" aria-label={m.recap_theme_label()} className="flex gap-3">
            {themes.map((item) => (
              <ThemeSwatch
                key={item.id}
                theme={item}
                label={themeLabel(item, rarity)}
                tier={SEASON_SHARE_TIER[report.card.rarity]}
                selected={item.id === theme.id}
                onSelect={() => setTheme(item)}
              />
            ))}
          </div>
        </div>
        <Button
          variant="outline"
          className="shrink-0"
          disabled={busy}
          aria-busy={busy}
          // The short label leans on the picture above; the accessible name says which one it saves.
          aria-label={busy ? undefined : `${m.recap_download_short()}: ${STYLE_LABELS[variant]()}`}
          onClick={() => void save(index, "finale")}
        >
          {busy ? (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          ) : failed ? (
            <TriangleAlert aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {/*
            Every label is laid in the same cell and only the current one shows, so the button is as wide as
            its longest label and keeps that width from "Download" to "Downloading" and back.
          */}
          <span className="grid justify-items-center">
            {DOWNLOAD_LABELS.map(({ state, label }) => (
              <span
                key={state}
                aria-hidden={state !== status}
                className={cn("col-start-1 row-start-1", state !== status && "invisible")}
              >
                {label()}
              </span>
            ))}
          </span>
        </Button>
      </div>
    </figure>
  )
}

/** The download button's labels by its state, all measured so its width never changes. */
const DOWNLOAD_LABELS = [
  { state: "idle", label: m.recap_download_short },
  { state: "busy", label: m.recap_downloading },
  { state: "failed", label: m.recap_download_failed }
] as const

const STYLE_LABELS: Record<RecapStyle, () => string> = {
  showcase: m.recap_style_showcase,
  poster: m.recap_style_poster,
  terminal: m.recap_style_terminal,
  bento: m.recap_style_bento
}

/**
 * A colour choice's name, one short word where it can be: the card's own colours by the rarity's name, and
 * the same colour by the same name in every picture.
 */
function themeLabel(theme: RecapTheme, rarity: string): string {
  switch (theme.id) {
    case "rarity":
      return rarity
    case "paper":
      return m.recap_theme_paper()
    case "black":
      return m.recap_theme_black()
    case "green":
      return m.recap_theme_green()
    case "volt":
      return m.recap_theme_volt()
    case "graphite":
      return m.recap_theme_graphite()
  }
}

/**
 * One colour choice as a small round swatch filled with its colour, with a gap between it and its ring when
 * chosen.
 */
function ThemeSwatch({
  theme,
  label,
  tier,
  selected,
  onSelect
}: {
  theme: RecapTheme
  label: string
  tier: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onSelect}
      style={{ backgroundColor: theme.swatch ?? tier }}
      className={cn(
        // The hit area stays a comfortable 24px around the small dot; the faint edge keeps a black or white
        // swatch visible on a page of the same colour.
        "relative size-4 cursor-pointer rounded-full shadow-[inset_0_0_0_1px_rgb(128_128_128/0.45)] outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected && "ring-1 ring-foreground ring-offset-[3px] ring-offset-background"
      )}
    />
  )
}
