import { useRef, useState } from "react"

import { getFontEmbedCSS, toCanvas } from "html-to-image"
import { flushSync } from "react-dom"

import type { SeasonStoryKind } from "@/features/scout/helpers/season-story"
import {
  SEASON_VIDEO_FRAME,
  SEASON_VIDEO_SIZE,
  shouldShareScreen,
  storyScreenFileName
} from "@/features/scout/helpers/season-video"
import { assertVisible } from "@/features/scout/helpers/season-video-recorder"
import { freezeForCapture } from "@/features/scout/hooks/use-card-download"

/** Every image inside `root`, loaded and decoded, so no frame is captured with a blank avatar. */
export async function imagesReady(root: HTMLElement) {
  await Promise.all(
    Array.from(root.querySelectorAll("img")).map((image) => image.decode().catch(() => undefined))
  )
}

/**
 * Draws one still story screen (540×960 on the page) as a 1080×1920 canvas. `fontEmbedCSS` can be passed
 * in when several screens are drawn, since embedding the fonts is the slow part.
 */
export async function captureStoryFrame(
  screen: HTMLElement,
  fontEmbedCSS?: string
): Promise<HTMLCanvasElement> {
  // A hidden tab never finishes drawing a screen; stop at once instead of waiting forever.
  assertVisible()
  const restore = freezeForCapture(screen)
  try {
    return await toCanvas(screen, {
      pixelRatio: SEASON_VIDEO_SIZE.width / SEASON_VIDEO_FRAME.width,
      width: SEASON_VIDEO_FRAME.width,
      height: SEASON_VIDEO_FRAME.height,
      fontEmbedCSS: fontEmbedCSS ?? (await getFontEmbedCSS(screen)),
      cacheBust: true
    })
  } finally {
    restore()
  }
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No PNG from the canvas"))))
  })
}

type StoryScreenOptions = {
  login: string
  year: number
  /** Called once a screen has been shared or downloaded. */
  onSaved?: (kind: SeasonStoryKind) => void
}

/**
 * Saves the story screen on show as a 1080×1920 PNG: the screen is drawn still off-screen, captured, then
 * offered to the phone's share sheet where it can take files, or downloaded.
 */
export function useStoryScreen({ login, year, onSaved }: StoryScreenOptions) {
  // The screen being captured; its still copy is on the page only while this is set.
  const [capturing, setCapturing] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const stillRef = useRef<HTMLDivElement>(null)

  const save = async (index: number, kind: SeasonStoryKind) => {
    if (capturing !== null) return
    setFailed(false)
    flushSync(() => setCapturing(index))
    try {
      const root = stillRef.current?.firstElementChild
      if (!(root instanceof HTMLElement))
        throw new Error("The screen's still copy is not on the page")
      await document.fonts.ready
      await imagesReady(root)
      const png = await canvasToPng(await captureStoryFrame(root))
      const file = new File([png], storyScreenFileName(login, year, kind), { type: "image/png" })
      const coarse = matchMedia("(pointer: coarse)").matches
      const canShareFile = "canShare" in navigator && navigator.canShare({ files: [file] })
      if (shouldShareScreen(canShareFile, coarse)) {
        try {
          await navigator.share({ files: [file] })
          onSaved?.(kind)
          return
        } catch (error) {
          // Closing the share sheet is a choice; anything else falls back to a download.
          if (error instanceof DOMException && error.name === "AbortError") return
        }
      }
      const url = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = url
      link.download = file.name
      link.click()
      URL.revokeObjectURL(url)
      onSaved?.(kind)
    } catch (error) {
      setFailed(true)
      // Reported, not swallowed: the button says it failed, the console keeps the cause.
      console.error(new Error("The story screen could not be saved", { cause: error }))
    } finally {
      setCapturing(null)
    }
  }

  return { capturing, failed, stillRef, save }
}
