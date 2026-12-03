import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useStoryScreen } from "@/features/scout/hooks/use-story-screen"

const toCanvas = vi.fn()
vi.mock("html-to-image", () => ({
  toCanvas: (...args: unknown[]) => toCanvas(...args),
  getFontEmbedCSS: () => Promise.resolve("")
}))

/** Puts a still copy where the hook looks for it, as the story does while saving. */
function withStill(hook: { current: ReturnType<typeof useStoryScreen> }) {
  const root = document.createElement("div")
  root.append(document.createElement("div"))
  hook.current.stillRef.current = root
}

describe("useStoryScreen", () => {
  // jsdom has no font loading; the fonts are simply ready.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve() }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    toCanvas.mockReset()
  })

  it("downloads the screen as a PNG named after it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const canvas = document.createElement("canvas")
    canvas.toBlob = (callback) => callback(new Blob(["png"], { type: "image/png" }))
    toCanvas.mockResolvedValue(canvas)
    const clicks: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicks.push(this.download)
    })
    vi.stubGlobal("URL", { ...URL, createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() })

    const { result } = renderHook(() => useStoryScreen({ login: "Octocat", year: 2026 }))
    withStill(result)
    await act(() => result.current.save(3, "card"))

    expect(clicks).toEqual(["gitscout-octocat-2026-card.png"])
    expect(result.current.failed).toBe(false)
    expect(result.current.capturing).toBeNull()
  })

  it("says so when the screen can't be drawn, and lets the story go on", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    toCanvas.mockRejectedValue(new Error("no canvas"))

    const { result } = renderHook(() => useStoryScreen({ login: "octocat", year: 2026 }))
    withStill(result)
    await act(() => result.current.save(0, "open"))

    expect(result.current.failed).toBe(true)
    expect(result.current.capturing).toBeNull()
    expect(toCanvas).toHaveBeenCalledOnce()
    expect(error).toHaveBeenCalledOnce()
  })
})
