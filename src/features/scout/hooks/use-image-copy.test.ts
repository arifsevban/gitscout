import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useImageCopy } from "@/features/scout/hooks/use-image-copy"

const toBlob = vi.fn()
vi.mock("html-to-image", () => ({
  toBlob: (...args: unknown[]) => toBlob(...args)
}))

class FakeClipboardItem {
  constructor(readonly items: Record<string, Promise<Blob>>) {}
}

describe("useImageCopy", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    toBlob.mockReset()
  })

  it("writes the clipboard during the click, before html-to-image has loaded or drawn the PNG", async () => {
    let resolvePng: (blob: Blob) => void = () => {}
    toBlob.mockReturnValue(new Promise<Blob>((resolve) => (resolvePng = resolve)))
    const write = vi.fn(async ([item]: FakeClipboardItem[]) => {
      await item?.items["image/png"]
    })
    vi.stubGlobal("ClipboardItem", FakeClipboardItem)
    vi.stubGlobal("navigator", { ...navigator, clipboard: { write } })

    const { result } = renderHook(() => useImageCopy("duel"))
    result.current.ref.current = document.createElement("div")

    let copied: Promise<string> = Promise.resolve("")
    act(() => {
      copied = result.current.copy()
    })

    // Synchronous: the gesture is still live, and the PNG has not been drawn yet.
    expect(write).toHaveBeenCalledOnce()
    expect(toBlob).not.toHaveBeenCalled()

    await vi.waitFor(() => expect(toBlob).toHaveBeenCalledOnce())
    resolvePng(new Blob(["png"], { type: "image/png" }))
    await act(async () => {
      await expect(copied).resolves.toBe("copied")
    })
    expect(document.querySelector("[data-export-clone]")).toBeNull()
  })
})
