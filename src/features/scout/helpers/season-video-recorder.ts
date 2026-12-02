import type { SeasonStoryTone } from "@/features/scout/constants/season-story.constants"
import {
  MIN_VIDEO_BYTES,
  pickVideoType,
  SEASON_VIDEO_BITRATE,
  SEASON_VIDEO_FPS,
  SEASON_VIDEO_SIZE,
  videoMoment,
  videoTimeline
} from "@/features/scout/helpers/season-video"

/** Stops the video quietly: the viewer cancelled or left the page. */
export class VideoCancelled extends Error {}
/** The tab went to the background; hidden tabs stop drawing, so the recording can't go on. */
export class VideoHidden extends Error {}

/**
 * The MP4 type this browser can record the story in, or null. Recording needs `MediaRecorder`, a canvas
 * stream and `roundRect` for the progress bars.
 */
export function detectVideoType(): string | null {
  if (
    typeof MediaRecorder === "undefined" ||
    !("captureStream" in HTMLCanvasElement.prototype) ||
    !("roundRect" in CanvasRenderingContext2D.prototype)
  ) {
    return null
  }
  return pickVideoType((type) => MediaRecorder.isTypeSupported(type))
}

/** Throws when the tab is hidden, before work that needs it on screen. */
export function assertVisible() {
  if (document.visibilityState === "hidden") throw new VideoHidden()
}

const PROGRESS_BAR = { inset: 24, top: 24, height: 6, gap: 8 } as const
const ZOOM_FROM = 1.035

/** Draws one moment of the video: the screens cross-fade and settle, the progress bars run on top. */
export function drawFrame(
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

type RecordOptions = {
  /** Each screen drawn at the video's size, in order. */
  frames: readonly HTMLCanvasElement[]
  tones: readonly SeasonStoryTone[]
  mimeType: string
  signal: AbortSignal
  /** Called with 0-1 as the recording moves on, at most once a percent. */
  onProgress: (progress: number) => void
}

/**
 * Plays the screens on a canvas in real time and records it. Rejects, rather than handing back a broken
 * file, when the recorder fails, the tab is hidden, the viewer cancels or the recording comes out empty.
 */
export function recordStoryVideo({
  frames,
  tones,
  mimeType,
  signal,
  onProgress
}: RecordOptions): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    if (document.visibilityState === "hidden") {
      reject(new VideoHidden())
      return
    }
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
    recorder.onerror = (event) => stop(new Error("The recorder failed", { cause: event }))
    recorder.onstop = () => {
      for (const track of stream.getTracks()) track.stop()
      if (failure) {
        reject(failure)
        return
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType })
      if (blob.size < MIN_VIDEO_BYTES) {
        reject(new Error(`The recording came out empty (${blob.size} bytes)`))
        return
      }
      resolve(blob)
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
        onProgress(percent / 100)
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
}
