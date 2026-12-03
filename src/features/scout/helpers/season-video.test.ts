import { describe, expect, it } from "vitest"

import {
  pickVideoType,
  shouldShareScreen,
  storyScreenFileName,
  videoFileName,
  videoMoment,
  videoTimeline
} from "@/features/scout/helpers/season-video"

describe("pickVideoType", () => {
  it("picks the best MP4 type the browser records", () => {
    expect(pickVideoType(() => true)).toBe("video/mp4;codecs=avc1.640028")
    expect(pickVideoType((type) => type === "video/mp4")).toBe("video/mp4")
  })

  it("never falls back to WebM, which story apps reject", () => {
    expect(pickVideoType((type) => type.startsWith("video/webm"))).toBeNull()
    expect(pickVideoType(() => false)).toBeNull()
  })
})

describe("videoTimeline", () => {
  it("gives every screen the same time and the last one longer", () => {
    const { segments, total } = videoTimeline(8)
    expect(segments).toHaveLength(8)
    expect(segments[0]).toEqual({ start: 0, end: 2600 })
    expect(segments[7]).toEqual({ start: 18_200, end: 21_800 })
    expect(total).toBe(21_800)
  })

  it("keeps a short story within story-app limits", () => {
    expect(videoTimeline(3).total).toBe(8800)
    expect(videoTimeline(8).total).toBeLessThanOrEqual(25_000)
  })
})

describe("videoMoment", () => {
  const { segments, total } = videoTimeline(3)

  it("finds the screen, how far into it the video is and its fade", () => {
    expect(videoMoment(segments, 0)).toEqual({ index: 0, progress: 0, fade: 1 })
    expect(videoMoment(segments, 1300)).toEqual({ index: 0, progress: 0.5, fade: 1 })
    expect(videoMoment(segments, 2600 + 175)).toMatchObject({ index: 1, fade: 0.5 })
  })

  it("holds the last screen at the end", () => {
    expect(videoMoment(segments, total)).toEqual({ index: 2, progress: 1, fade: 1 })
    expect(videoMoment(segments, total + 500)).toEqual({ index: 2, progress: 1, fade: 1 })
  })
})

describe("videoFileName", () => {
  it("names the file after the player and the season", () => {
    expect(videoFileName("OmerGulcicek", 2026)).toBe("gitscout-omergulcicek-2026.mp4")
  })
})

describe("storyScreenFileName", () => {
  it("names a saved screen after the player, the year and the screen", () => {
    expect(storyScreenFileName("OmerGulcicek", 2026, "place")).toBe(
      "gitscout-omergulcicek-2026-place.png"
    )
  })
})

describe("shouldShareScreen", () => {
  it("shares on phones that can share files and downloads everywhere else", () => {
    expect(shouldShareScreen(true, true)).toBe(true)
    expect(shouldShareScreen(true, false)).toBe(false)
    expect(shouldShareScreen(false, true)).toBe(false)
  })
})
