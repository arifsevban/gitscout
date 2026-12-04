import { useRef, useState } from "react"

import { freezeForCapture } from "@/features/scout/helpers/freeze-for-capture"
import { copyOrDownloadPng } from "@/features/scout/helpers/save-image"

const PIXEL_RATIO = 2

/**
 * The card already prints its address in the nameplate band, so the capture is the card as shown.
 * html-to-image is loaded here, on the first capture, so it stays out of the page's own bundle.
 */
function renderShareCanvas(node: HTMLElement): Promise<HTMLCanvasElement> {
  // Freeze only once the module is here, so the card's animations don't stall while it downloads.
  return import("html-to-image").then(({ toCanvas }) => {
    const restore = freezeForCapture(node)
    return toCanvas(node, { pixelRatio: PIXEL_RATIO, cacheBust: true }).finally(restore)
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Görsel oluşturulamadı"))))
  })
}

function saveFile(href: string, fileName: string) {
  const link = document.createElement("a")
  link.href = href
  link.download = `${fileName}.png`
  link.click()
}

/** Kartı paylaşılabilir bir PNG olarak indirir ya da panoya kopyalar. */
export function useCardDownload(fileName: string) {
  const cardRef = useRef<HTMLElement>(null)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isCopying, setIsCopying] = useState(false)

  const download = async () => {
    const node = cardRef.current
    if (!node) return
    setIsDownloading(true)
    try {
      const canvas = await renderShareCanvas(node)
      saveFile(canvas.toDataURL("image/png"), fileName)
    } catch (error) {
      throw new Error("Kart görseli oluşturulamadı", { cause: error })
    } finally {
      setIsDownloading(false)
    }
  }

  /** Pano izni yoksa görsel kaybolmasın diye dosya olarak indirilir. */
  const copy = async (): Promise<"copied" | "downloaded" | "skipped"> => {
    const node = cardRef.current
    if (!node) return "skipped"
    setIsCopying(true)
    try {
      // `return await` keeps a failed PNG inside this try, so it is wrapped below.
      return await copyOrDownloadPng(renderShareCanvas(node).then(canvasToBlob), `${fileName}.png`)
    } catch (error) {
      throw new Error("Kart görseli kopyalanamadı", { cause: error })
    } finally {
      setIsCopying(false)
    }
  }

  return { cardRef, download, isDownloading, copy, isCopying }
}
