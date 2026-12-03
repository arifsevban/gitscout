import { describe, expect, it } from "vitest"

import { shouldShareScreen, storyScreenFileName } from "@/features/scout/helpers/story-frame"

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
