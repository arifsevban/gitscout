import { describe, expect, it } from "vitest"

import { OG_DESIGN_VERSION, ogVersion, weekStamp } from "@/features/scout/helpers/og-version"

describe("ogVersion", () => {
  it("leads with the design version", () => {
    expect(ogVersion(1700000000000)).toBe(`${OG_DESIGN_VERSION}.1700000000000`)
  })

  it("follows the newest stamp", () => {
    expect(ogVersion(10, 30, 20)).toBe(`${OG_DESIGN_VERSION}.30`)
  })
})

describe("weekStamp", () => {
  it("stays the same for seven days, then moves on", () => {
    const week = 7 * 24 * 60 * 60_000
    expect(weekStamp(week * 10)).toBe(10)
    expect(weekStamp(week * 11 - 1)).toBe(10)
    expect(weekStamp(week * 11)).toBe(11)
  })
})
