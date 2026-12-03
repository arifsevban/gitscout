import { describe, expect, it } from "vitest"

import { recapPath } from "@/helpers/recap-path"

describe("recapPath", () => {
  it("moves the old season addresses to the recap, keeping the language and the query", () => {
    expect(recapPath("/season", "")).toBe("/recap")
    expect(recapPath("/tr/season", "")).toBe("/tr/recap")
    expect(recapPath("/u/octocat/season", "?year=2025")).toBe("/u/octocat/recap?year=2025")
    expect(recapPath("/tr/u/octocat/season/", "")).toBe("/tr/u/octocat/recap")
  })
})
