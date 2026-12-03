import { describe, expect, it } from "vitest"

import { analyticsPath } from "@/helpers/analytics-path"

describe("analyticsPath", () => {
  it("hides a league's code", () => {
    expect(analyticsPath("/tr/league/a1B2c3")).toBe("/tr/league/[code]")
  })

  it("counts every top page under one path", () => {
    expect(analyticsPath("/top/turkiye")).toBe("/top/[page]")
    expect(analyticsPath("/tr/top/typescript/")).toBe("/tr/top/[page]/")
  })

  it("leaves other paths alone", () => {
    for (const path of [
      "/",
      "/tr",
      "/top",
      "/league",
      "/u/top",
      "/u/octocat/recap",
      "/vs/top/league",
      "/vs/league/top"
    ]) {
      expect(analyticsPath(path)).toBe(path)
    }
  })
})
