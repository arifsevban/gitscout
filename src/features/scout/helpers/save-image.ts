/**
 * Hands a file to the browser as a download. `fileName` carries its extension. The address is freed a
 * moment later: freed right away, some browsers cancel the download.
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Copies a PNG to the clipboard, or downloads it when the clipboard refuses, so the image is never lost.
 * Call it straight from the click handler, with no `await` before it: Safari only lets the clipboard be
 * written during the user's gesture, so the promise goes into the ClipboardItem unresolved. It settles
 * only after `png` has, so the caller's cleanup can sit in a `finally`. A PNG that cannot be made rejects.
 */
export async function copyOrDownloadPng(
  png: Promise<Blob>,
  fileName: string
): Promise<"copied" | "downloaded"> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
    return "copied"
  } catch {
    // Not a failure: no clipboard permission (or no ClipboardItem) means the file is downloaded instead.
    downloadBlob(await png, fileName)
    return "downloaded"
  }
}
