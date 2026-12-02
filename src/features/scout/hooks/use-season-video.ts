import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { getFontEmbedCSS, toCanvas } from "html-to-image"
import { flushSync } from "react-dom"

import type { SeasonStoryTone } from "@/features/scout/constants/season-story.constants"
import {
  pickVideoType,
  SEASON_VIDEO_BITRATE,
  SEASON_VIDEO_FPS,
  SEASON_VIDEO_FRAME,
  SEASON_VIDEO_SIZE,
  videoFileName,
  videoMoment,
  videoTimeline
} from "@/features/scout/helpers/season-video"
import { freezeForCapture } from "@/features/scout/hooks/use-card-download"

export type SeasonVideoState =
  | { status: "idle" }
  | { status: "preparing"; progress: number }
  | { status: "recording"; progress: number }
  | { status: "ready"; url: string; file: File }
  | { status: "error"; reason: "hidden" | "failed" }

/** Thrown inside the pipeline to stop it; never shown. */
class VideoCancelled extends Error {}
class VideoHidden extends Error {}

const noSubscribe = () => () => {}

/** The MP4 type this browser records in; null when it can't, undefined on the server. */
function detectVideoType(): string | null {
  if (typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) {
    return null
  }
  return pickVideoType((type) => MediaRecorder.isTypeSupported(type))
}

const PROGRESS_BAR = { inset: 24, top: 24, height: 6, gap: 8 } as const
const ZOOM_FROM = 1.035

/** Draws one moment of the video: the screens cross-fade and settle, the progress bars run on top. */
function drawFrame(
  context: CanvasRenderingContext2D,
  frames: readonly HTMLCanvasElement[],
  tones: readonly SeasonStoryTone[],
  segments: ReturnType<typeof videoTimeline>["segments"],
  time: number
) {
  const { width, height } = SEASON_VIDEO_SIZE
  const { index, progress, fade } = videoMoment(segments, time)
  const drawScreen = (frame: HTMLCanvasElement | undefined, zoom: number, alpha: number) => {
    if (!frame) return
    context.globalAlpha = alpha
    const w = width * zoom
    const h = height * zoom
    context.drawImage(frame, (width - w) / 2, (height - h) / 2, w, h)
  }
  context.globalAlpha = 1
  context.fillStyle = "#0a0a0a"
  context.fillRect(0, 0, width, height)
  if (fade < 1) drawScreen(frames[index - 1], 1, 1)
  // A slow settle from a little closer, easing out, so each screen arrives rather than sits.
  const settle = 1 - (1 - progress) ** 3
  drawScreen(frames[index], ZOOM_FROM - (ZOOM_FROM - 1) * settle, fade)
  context.globalAlpha = 1

  const dark = tones[index] === "fill"
  const count = frames.length
  const barWidth = (width - PROGRESS_BAR.inset * 2 - PROGRESS_BAR.gap * (count - 1)) / count
  for (let bar = 0; bar < count; bar++) {
    const x = PROGRESS_BAR.inset + bar * (barWidth + PROGRESS_BAR.gap)
    const filled = bar < index ? 1 : bar === index ? progress : 0
    context.fillStyle = dark ? "rgb(10 10 10 / 0.22)" : "rgb(255 255 255 / 0.28)"
    context.beginPath()
    context.roundRect(x, PROGRESS_BAR.top, barWidth, PROGRESS_BAR.height, PROGRESS_BAR.height / 2)
    context.fill()
    if (filled > 0) {
      context.fillStyle = dark ? "#0a0a0a" : "#ffffff"
      context.beginPath()
      context.roundRect(
        x,
        PROGRESS_BAR.top,
        barWidth * filled,
        PROGRESS_BAR.height,
        PROGRESS_BAR.height / 2
      )
      context.fill()
    }
  }
}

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

  const record = (frames: HTMLCanvasElement[], mimeType: string, signal: AbortSignal) =>
    new Promise<Blob>((resolve, reject) => {
      const canvas = document.createElement("canvas")
      canvas.width = SEASON_VIDEO_SIZE.width
      canvas.height = SEASON_VIDEO_SIZE.height
      const context = canvas.getContext("2d")
      if (!context) {
        reject(new Error("No 2D canvas"))
        return
      }
      const { segments, total } = videoTimeline(frames.length)
      drawFrame(context, frames, tones, segments, 0)
      const stream = canvas.captureStream(SEASON_VIDEO_FPS)
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: SEASON_VIDEO_BITRATE
      })
      const chunks: Blob[] = []
      let frame = 0
      let failure: Error | null = null
      const stop = (error?: Error) => {
        failure ??= error ?? null
        window.cancelAnimationFrame(frame)
        document.removeEventListener("visibilitychange", onVisibility)
        signal.removeEventListener("abort", onAbort)
        if (recorder.state !== "inactive") recorder.stop()
      }
      const onVisibility = () => {
        if (document.visibilityState === "hidden") stop(new VideoHidden())
      }
      const onAbort = () => stop(new VideoCancelled())
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        for (const track of stream.getTracks()) track.stop()
        if (failure) reject(failure)
        else resolve(new Blob(chunks, { type: "video/mp4" }))
      }
      document.addEventListener("visibilitychange", onVisibility)
      signal.addEventListener("abort", onAbort)
      recorder.start()
      const started = performance.now()
      let shown = -1
      const tick = () => {
        const time = performance.now() - started
        drawFrame(context, frames, tones, segments, Math.min(time, total))
        // The page re-renders once a percent, not once a frame.
        const percent = Math.min(100, Math.floor((time / total) * 100))
        if (percent !== shown) {
          shown = percent
          setState({ status: "recording", progress: percent / 100 })
        }
        if (time < total) {
          frame = window.requestAnimationFrame(tick)
          return
        }
        // One more frame after the end, so the recorder keeps the last screen to its full length.
        frame = window.requestAnimationFrame(() => {
          drawFrame(context, frames, tones, segments, total)
          stop()
        })
      }
      frame = window.requestAnimationFrame(tick)
    })

  const start = async () => {
    if (!type) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    // The stills mount with this render, so the capture below finds them on the page.
    flushSync(() => setState({ status: "preparing", progress: 0 }))
    try {
      const frames = await capture(controller.signal)
      const blob = await record(frames, type, controller.signal)
      const file = new File([blob], fileName, { type: "video/mp4" })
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
