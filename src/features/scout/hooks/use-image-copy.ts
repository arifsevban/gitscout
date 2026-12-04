import { useRef, useState } from "react"

import { copyOrDownloadPng } from "@/features/scout/helpers/save-image"

/** Görselde istenmeyen öğeler (ör. düğmeler) bu işaretle dışarıda kalır. */
const EXCLUDE_ATTRIBUTE = "data-export-hidden"

/** Marks the off-screen copy; CSS stops its animations so it is drawn in its final state. */
const CLONE_ATTRIBUTE = "data-export-clone"

/** Görselin alt boşluğu: son içerikten itibaren. */
const BOTTOM_PADDING = 32

/**
 * An off-screen copy of the area without the excluded elements. html-to-image fixes every element's
 * computed height in its copy, so filtering elements out there leaves their space blank (e.g. under
 * the mobile duel cards); removing them here lets the layout close up before the image is drawn.
 */
function createExportClone(node: HTMLElement): { clone: HTMLElement; host: HTMLElement } {
  const host = document.createElement("div")
  host.setAttribute(CLONE_ATTRIBUTE, "")
  host.setAttribute("aria-hidden", "true")
  host.inert = true
  Object.assign(host.style, {
    position: "fixed",
    top: "0",
    left: "-100000px",
    width: `${node.offsetWidth}px`,
    pointerEvents: "none"
  })

  const clone = node.cloneNode(true)
  if (!(clone instanceof HTMLElement)) throw new Error("Görsel alanı kopyalanamadı")
  clone.removeAttribute("id")
  for (const excluded of clone.querySelectorAll(`[${EXCLUDE_ATTRIBUTE}]`)) excluded.remove()

  host.append(clone)
  document.body.append(host)
  return { clone, host }
}

/** Height of the copy up to its last content, plus a fixed bottom margin. */
function contentHeight(node: HTMLElement): number {
  const paddingBottom = parseFloat(getComputedStyle(node).paddingBottom) || 0
  return Math.ceil(node.offsetHeight - paddingBottom + BOTTOM_PADDING)
}

/**
 * Bir DOM alanını PNG olarak panoya kopyalar; pano izni yoksa dosya olarak indirir. Arka plan sayfanın zemin rengiyle doldurulur,
 * yoksa görsel şeffaf olur ve yapıştırılan yerde okunmaz.
 */
export function useImageCopy(fileName: string) {
  const ref = useRef<HTMLElement>(null)
  const [isCopying, setIsCopying] = useState(false)

  const copy = async (): Promise<"copied" | "downloaded" | "skipped"> => {
    const node = ref.current
    if (!node) return "skipped"
    setIsCopying(true)
    const { clone, host } = createExportClone(node)
    try {
      const options = {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        width: clone.offsetWidth,
        height: contentHeight(clone),
        // Alan sayfada `mx-auto` ile ortalanıyor; kopyada bu boşluk içeriği sağa iter ve keser.
        style: { margin: "0" }
      }
      // html-to-image loads inside the PNG promise, never awaited here: Safari needs the clipboard
      // written during the click, and an `await` before `copyOrDownloadPng` would end the gesture.
      const blob = import("html-to-image")
        .then(({ toBlob }) => toBlob(clone, options))
        .then((result) => {
          if (!result) throw new Error("Görsel oluşturulamadı")
          return result
        })
      // `return await` keeps the copy on the page until the PNG is drawn; `finally` removes it after.
      return await copyOrDownloadPng(blob, `${fileName}.png`)
    } finally {
      host.remove()
      setIsCopying(false)
    }
  }

  return {
    ref,
    copy,
    isCopying,
    excludeProps: { [EXCLUDE_ATTRIBUTE]: "" }
  }
}
