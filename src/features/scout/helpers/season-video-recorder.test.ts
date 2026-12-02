import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  detectVideoType,
  recordStoryVideo,
  VideoHidden
} from "@/features/scout/helpers/season-video-recorder"

/** A recorder that hands back whatever bytes the test gives it, as soon as it is stopped. */
function mockRecorder(bytes: number, failOnStart = false) {
  class FakeRecorder {
    static isTypeSupported = () => true
    state: "inactive" | "recording" = "inactive"
    mimeType = "video/mp4;codecs=avc1.640028"
    ondataavailable: ((event: { data: Blob }) => void) | null = null
    onerror: ((event: Event) => void) | null = null
    onstop: (() => void) | null = null
    start() {
      this.state = "recording"
      if (failOnStart) setTimeout(() => this.onerror?.(new Event("error")), 0)
    }
    stop() {
      this.state = "inactive"
      this.ondataavailable?.({ data: new Blob([new Uint8Array(bytes)]) })
      this.onstop?.()
    }
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder)
}

const context = {
  globalAlpha: 1,
  fillStyle: "",
  fillRect: vi.fn(),
  drawImage: vi.fn(),
  beginPath: vi.fn(),
  roundRect: vi.fn(),
  fill: vi.fn()
}

function record() {
  return recordStoryVideo({
    frames: [document.createElement("canvas")],
    tones: ["top"],
    mimeType: "video/mp4",
    signal: new AbortController().signal,
    onProgress: vi.fn()
  })
}

describe("recordStoryVideo", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D
    )
    Object.defineProperty(HTMLCanvasElement.prototype, "captureStream", {
      configurable: true,
      value: () => ({ getTracks: () => [] })
    })
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => callback(0), 0)
    )
    vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id))
    // The first tick already finds the whole story played, so each test ends at once.
    let calls = 0
    vi.spyOn(performance, "now").mockImplementation(() => (calls++ === 0 ? 0 : 1e6))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("hands back the recording", async () => {
    mockRecorder(200_000)
    const blob = await record()
    expect(blob.size).toBe(200_000)
    expect(blob.type).toBe("video/mp4;codecs=avc1.640028")
  })

  it("never calls an empty recording a video", async () => {
    mockRecorder(0)
    await expect(record()).rejects.toThrow(/empty/)
  })

  it("stops when the recorder fails", async () => {
    mockRecorder(200_000, true)
    vi.spyOn(performance, "now").mockReturnValue(0)
    await expect(record()).rejects.toThrow(/recorder failed/)
  })

  it("doesn't start in a hidden tab, where drawing stops", async () => {
    mockRecorder(200_000)
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden")
    await expect(record()).rejects.toBeInstanceOf(VideoHidden)
  })
})

describe("detectVideoType", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("is null without MediaRecorder", () => {
    vi.stubGlobal("MediaRecorder", undefined)
    expect(detectVideoType()).toBeNull()
  })
})
