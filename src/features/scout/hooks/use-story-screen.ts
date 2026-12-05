import { useRef, useState } from "react"

import { flushSync } from "react-dom"

import { freezeForCapture } from "@/features/scout/helpers/freeze-for-capture"
import { downloadBlob } from "@/features/scout/helpers/save-image"
import { storyScreenName } from "@/features/scout/helpers/season-story"
import type { SeasonStoryKind } from "@/features/scout/helpers/season-story"
import {
  shouldShareScreen,
  STORY_FRAME,
  STORY_IMAGE_SIZE,
  storyScreenFileName
} from "@/features/scout/helpers/story-frame"

/** Thrown when a capture can't run because the tab is in the background, where drawing stops. */
class StoryHidden extends Error {}

/** Throws when the tab is hidden, before work that needs it on screen. */
function assertVisible() {
  if (document.visibilityState === "hidden") throw new StoryHidden()
}

/** Every image inside `root`, loaded and decoded, so no frame is captured with a blank avatar. */
async function imagesReady(root: HTMLElement) {
  await Promise.all(
    // decode() rejects for a broken image; that is not fatal here: the capture goes on and the image paints as it does on screen.
    Array.from(root.querySelectorAll("img")).map((image) => image.decode().catch(() => undefined))
  )
}

/** The page's fonts as embeddable CSS; the same for every screen, so it is worked out once per page. */
let fontEmbedCSS: Promise<string> | null = null

/** Embedding the fonts is the slow part of a capture; every saved screen shares one copy. */
function storyFontEmbedCSS(node: HTMLElement): Promise<string> {
  fontEmbedCSS ??= import("html-to-image")
    .then(({ getFontEmbedCSS }) => getFontEmbedCSS(node))
    .catch((error: unknown) => {
      // A failed attempt isn't kept, so the next capture tries again.
      fontEmbedCSS = null
      throw new Error("The story's fonts could not be embedded", { cause: error })
    })
  return fontEmbedCSS
}

/**
 * Draws one still screen at twice its size on the page: a story screen (540×960) as 1080×1920, a square or
 * 4:3 recap picture at its own size doubled.
 */
async function captureStoryFrame(screen: HTMLElement): Promise<HTMLCanvasElement> {
  // A hidden tab never finishes drawing a screen; stop at once instead of waiting forever.
  assertVisible()
  // Loaded on the first capture, so html-to-image stays out of the page's own bundle.
  const { toCanvas } = await import("html-to-image")
  const restore = freezeForCapture(screen)
  try {
    return await toCanvas(screen, {
      pixelRatio: STORY_IMAGE_SIZE.width / STORY_FRAME.width,
      width: screen.offsetWidth,
      height: screen.offsetHeight,
      fontEmbedCSS: await storyFontEmbedCSS(screen),
      // The avatars are already in the browser's cache from the page's <img>, fetched without CORS; a fresh
      // address makes the capture fetch them again with CORS, or the canvas could not read them.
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
  /** The screen on show; a ready file or a failure belongs to the screen it was made for. */
  current: number
  /** Called once a screen has been shared or downloaded. */
  onSaved?: (kind: SeasonStoryKind) => void
  /**
   * Whether phones get the two-step share sheet; false downloads at once everywhere, for a button that
   * should only ever do what it says.
   */
  shareOnPhones?: boolean
  /** The picture's part of the file name, in place of the screen's ("summary-square"). */
  fileName?: string
}

type ReadyScreen = { index: number; kind: SeasonStoryKind; file: File }

/**
 * Saves the story screen on show as a 1080×1920 PNG: the screen is drawn still off-screen and captured.
 * Phones that share files get it in two steps, because drawing takes longer than a tap stays "fresh" and
 * the share sheet then refuses to open: first the file is made, then a "share" button opens the sheet
 * with a new tap. Everywhere else the file downloads at once.
 */
export function useStoryScreen({
  login,
  year,
  current,
  onSaved,
  shareOnPhones = true,
  fileName
}: StoryScreenOptions) {
  // The screen being captured; its still copy is on the page only while this is set.
  const [capturing, setCapturing] = useState<number | null>(null)
  const [failedAt, setFailedAt] = useState<number | null>(null)
  const [ready, setReady] = useState<ReadyScreen | null>(null)
  const stillRef = useRef<HTMLDivElement>(null)

  const fail = (index: number, error: unknown) => {
    setFailedAt(index)
    // Reported, not swallowed: the button says it failed, the console keeps the cause.
    console.error(new Error("The story screen could not be saved", { cause: error }))
  }

  const save = async (index: number, kind: SeasonStoryKind) => {
    if (capturing !== null) return
    setFailedAt(null)
    setReady(null)
    flushSync(() => setCapturing(index))
    try {
      const root = stillRef.current?.firstElementChild
      if (!(root instanceof HTMLElement)) {
        throw new Error("The screen's still copy is not on the page")
      }
      await document.fonts.ready
      await imagesReady(root)
      const png = await canvasToPng(await captureStoryFrame(root))
      const file = new File(
        [png],
        storyScreenFileName(login, year, fileName ?? storyScreenName(kind)),
        {
          type: "image/png"
        }
      )
      const coarse = matchMedia("(pointer: coarse)").matches
      const canShareFile = "canShare" in navigator && navigator.canShare({ files: [file] })
      if (shareOnPhones && shouldShareScreen(canShareFile, coarse)) {
        setReady({ index, kind, file })
        return
      }
      downloadBlob(file, file.name)
      onSaved?.(kind)
    } catch (error) {
      fail(index, error)
    } finally {
      setCapturing(null)
    }
  }

  /**
   * Downloads a picture the server already draws (the recap's landscape preview) in place of capturing
   * the screen; it shares the capture's busy and failed states.
   */
  const download = async (url: string, index: number, kind: SeasonStoryKind) => {
    if (capturing !== null) return
    setFailedAt(null)
    setReady(null)
    setCapturing(index)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`The picture answered ${response.status}`)
      const file = new File(
        [await response.blob()],
        storyScreenFileName(login, year, storyScreenName(kind)),
        {
          type: "image/png"
        }
      )
      downloadBlob(file, file.name)
      onSaved?.(kind)
    } catch (error) {
      fail(index, error)
    } finally {
      setCapturing(null)
    }
  }

  /** Opens the share sheet for the file made last; called from its own tap. */
  const share = async () => {
    if (!ready) return
    try {
      await navigator.share({ files: [ready.file] })
      setReady(null)
      onSaved?.(ready.kind)
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        // Closing the sheet is a choice: the file stays ready for another try.
        return
      }
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        // The browser still refuses the sheet; the file is saved instead of being lost.
        setReady(null)
        downloadBlob(ready.file, ready.file.name)
        onSaved?.(ready.kind)
        return
      }
      setReady(null)
      fail(ready.index, error)
    }
  }

  return {
    capturing,
    failed: failedAt === current,
    /** Whether the screen on show has a file waiting for its share tap. */
    shareReady: ready?.index === current,
    stillRef,
    save,
    download,
    share
  }
}
