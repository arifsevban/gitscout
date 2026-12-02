import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { getFontEmbedCSS, toCanvas } from "html-to-image"
import { flushSync } from "react-dom"

import type { SeasonStoryTone } from "@/features/scout/constants/season-story.constants"
import {
  SEASON_VIDEO_FRAME,
  SEASON_VIDEO_SIZE,
  videoFileName
} from "@/features/scout/helpers/season-video"
import {
  assertVisible,
  detectVideoType,
  recordStoryVideo,
  VideoCancelled,
  VideoHidden
} from "@/features/scout/helpers/season-video-recorder"
import { freezeForCapture } from "@/features/scout/hooks/use-card-download"

export type SeasonVideoState =
  | { status: "idle" }
  | { status: "preparing"; progress: number }
  | { status: "recording"; progress: number }
  | { status: "ready"; url: string; file: File }
  | { status: "error"; reason: "hidden" | "failed" }

const noSubscribe = () => () => {}

/** Every image inside the stills, loaded and decoded, so no frame is captured with a blank avatar. */
async function imagesReady(root: HTMLElement) {
  await Promise.all(
    Array.from(root.querySelectorAll("img")).map((image) => image.decode().catch(() => undefined))
  )
}

type SeasonVideoOptions = {
  login: string
  year: number
  /** Each screen's tone, in order; the progress bars darken on the filled screens. */
  tones: readonly SeasonStoryTone[]
}

/**
 * Records the season story as a 1080×1920 MP4 in the browser: each still screen is drawn to an image,
 * then a canvas plays them with cross-fades and moving progress bars while `MediaRecorder` records it.
 * Browsers that can't record MP4 get `supported: false`; a hidden tab stops the recording, because
 * hidden tabs stop drawing.
 */
export function useSeasonVideo({ login, year, tones }: SeasonVideoOptions) {
  const type = useSyncExternalStore(noSubscribe, detectVideoType, () => undefined)
  const [state, setState] = useState<SeasonVideoState>({ status: "idle" })
  const stillsRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const fileName = videoFileName(login, year)

  const readyUrl = state.status === "ready" ? state.url : null
  useEffect(() => {
    if (!readyUrl) return
    return () => URL.revokeObjectURL(readyUrl)
  }, [readyUrl])

  // Leaving the page stops a recording in progress.
  useEffect(() => () => abortRef.current?.abort(), [])

  const capture = async (signal: AbortSignal): Promise<HTMLCanvasElement[]> => {
    const root = stillsRef.current
    if (!root) throw new Error("The video's screens are not on the page")
    assertVisible()
    await document.fonts.ready
    await imagesReady(root)
    const screens = Array.from(root.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement
    )
    // Embedding the fonts is the slow part; done once, it serves every screen.
    const fontEmbedCSS = await getFontEmbedCSS(root)
    const frames: HTMLCanvasElement[] = []
    for (const [index, screen] of screens.entries()) {
      if (signal.aborted) throw new VideoCancelled()
      // A hidden tab never finishes drawing a screen; stop at once instead of waiting at 0%.
      assertVisible()
      const restore = freezeForCapture(screen)
      try {
        frames.push(
          await toCanvas(screen, {
            pixelRatio: SEASON_VIDEO_SIZE.width / SEASON_VIDEO_FRAME.width,
            width: SEASON_VIDEO_FRAME.width,
            height: SEASON_VIDEO_FRAME.height,
            fontEmbedCSS,
            cacheBust: true
          })
        )
      } finally {
        restore()
      }
      setState({ status: "preparing", progress: (index + 1) / screens.length })
    }
    return frames
  }

  const start = async () => {
    if (!type) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    // The stills mount with this render, so the capture below finds them on the page.
    flushSync(() => setState({ status: "preparing", progress: 0 }))
    try {
      const frames = await capture(controller.signal)
      const blob = await recordStoryVideo({
        frames,
        tones,
        mimeType: type,
        signal: controller.signal,
        onProgress: (progress) => setState({ status: "recording", progress })
      })
      const file = new File([blob], fileName, { type: blob.type })
      const url = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = url
      link.download = fileName
      link.click()
      setState({ status: "ready", url, file })
    } catch (error) {
      if (error instanceof VideoCancelled) setState({ status: "idle" })
      else if (error instanceof VideoHidden) setState({ status: "error", reason: "hidden" })
      else {
        setState({ status: "error", reason: "failed" })
        // Reported, not swallowed: the button shows the failure, the console keeps the cause.
        console.error(new Error("The season video could not be made", { cause: error }))
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const cancel = () => abortRef.current?.abort()

  return {
    /** Undefined until the browser has been asked; then whether it can record MP4. */
    supported: type === undefined ? undefined : type !== null,
    state,
    fileName,
    /** Whether the still screens need to be on the page for a capture. */
    capturing: state.status === "preparing",
    stillsRef,
    start,
    cancel
  }
}

export type SeasonVideo = ReturnType<typeof useSeasonVideo>
