import { describe, expect, it } from "vitest"

import {
  OG_DESIGN_VERSION,
  ogVersion,
  recapOgPath,
  recapOgVersion,
  weekStamp
} from "@/features/scout/helpers/og-version"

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

describe("recap preview address", () => {
  it("moves with the card's refresh time, like the profile preview", () => {
    expect(recapOgVersion("2026-12-01T10:00:00.000Z")).toBe(
      ogVersion(Date.parse("2026-12-01T10:00:00.000Z"))
    )
    expect(recapOgPath("omergulcicek")).toBe("/og/recap/omergulcicek")
  })
})
