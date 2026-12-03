import { useEffect, useRef } from "react"

import { Clapperboard, Download, Share2, X } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import type { SeasonVideo } from "@/features/scout/hooks/use-season-video"
import * as m from "@/paraglide/messages.js"

type SeasonVideoButtonProps = {
  video: SeasonVideo
  /** "page" uses the site's buttons; "story" is drawn in the story's own colours. */
  variant: "page" | "story"
  /** The story's buttons, passed in so both places share one look per surface. */
  storyClassName?: string
}

/**
 * Starts the season video and shows how it is going: a percentage and a cancel button while it is made,
 * then a link to save it again (the browser may block the automatic download after a long wait) and a
 * share button where the device can share files. Browsers that can't record MP4 don't see it at all; until
 * the browser has been asked, an empty box of the same size holds its place.
 */
export function SeasonVideoButton({ video, variant, storyClassName }: SeasonVideoButtonProps) {
  const { state, supported } = video
  const story = variant === "story"
  const mainRef = useRef<HTMLButtonElement>(null)
  // Set on cancel: the cancel button disappears, so focus goes back to the main one once it is usable.
  const refocus = useRef(false)

  useEffect(() => {
    if (state.status !== "idle" || !refocus.current) return
    refocus.current = false
    mainRef.current?.focus()
  }, [state.status])
  const busy = state.status === "preparing" || state.status === "recording"
  const percent = busy ? Math.round(state.progress * 100) : 0
  const canShare =
    state.status === "ready" &&
    typeof navigator !== "undefined" &&
    "canShare" in navigator &&
    navigator.canShare({ files: [state.file] })

  const share = async () => {
    if (state.status !== "ready") return
    try {
      await navigator.share({ files: [state.file] })
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return
      throw new Error("The season video could not be shared", { cause: error })
    }
  }

  const label = busy
    ? state.status === "preparing"
      ? m.season_video_preparing({ pct: percent })
      : m.season_video_recording({ pct: percent })
    : m.season_video_download()

  if (supported === false) return null
  if (supported === undefined) {
    return <div aria-hidden className={cn("w-full", story ? "h-12" : "h-9")} />
  }

  const cancel = () => {
    refocus.current = true
    video.cancel()
  }

  const main = story ? (
    <button
      ref={mainRef}
      type="button"
      onClick={() => void video.start()}
      disabled={busy}
      className={cn(storyClassName, "relative w-full overflow-hidden")}
    >
      {busy ? (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-black/15"
          style={{ width: `${percent}%` }}
        />
      ) : null}
      <Clapperboard aria-hidden className="relative size-4" />
      <span className="relative tabular-nums">{label}</span>
    </button>
  ) : (
    <Button
      ref={mainRef}
      // Second to the story image on the page, until the video's place is decided.
      variant="ghost"
      className="relative w-full overflow-hidden"
      onClick={() => void video.start()}
      disabled={busy}
    >
      {busy ? (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-foreground/10"
          style={{ width: `${percent}%` }}
        />
      ) : null}
      <Clapperboard aria-hidden className="relative" />
      <span className="relative tabular-nums">{label}</span>
    </Button>
  )

  const note =
    state.status === "error"
      ? state.reason === "hidden"
        ? m.season_video_hidden()
        : m.season_video_failed()
      : busy
        ? m.season_video_keep_open()
        : state.status === "ready"
          ? m.season_video_ready()
          : null

  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex gap-2">
        {main}
        {busy ? (
          <Button
            variant={story ? "ghost" : "outline"}
            size="icon"
            aria-label={m.season_video_cancel()}
            onClick={cancel}
            className={cn("shrink-0", story && "h-12 rounded-full text-white hover:bg-white/10")}
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>
      {state.status === "ready" ? (
        <div className="flex items-center justify-center gap-3 text-sm">
          <a
            href={state.url}
            download={video.fileName}
            className={cn(
              "inline-flex items-center gap-1.5 font-semibold underline underline-offset-4",
              story && "min-h-11 px-2"
            )}
          >
            <Download aria-hidden className="size-4" />
            {m.season_video_save()}
          </a>
          {canShare ? (
            <button
              type="button"
              onClick={() => void share()}
              className={cn(
                "inline-flex items-center gap-1.5 font-semibold underline underline-offset-4",
                story && "min-h-11 px-2"
              )}
            >
              <Share2 aria-hidden className="size-4" />
              {m.season_video_share()}
            </button>
          ) : null}
        </div>
      ) : null}
      <p
        aria-live="polite"
        className={cn(
          "text-center text-xs text-pretty",
          story ? "text-white/80" : "text-muted-foreground",
          !note && "sr-only"
        )}
      >
        {note}
      </p>
    </div>
  )
}
