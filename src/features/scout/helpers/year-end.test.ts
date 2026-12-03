import { describe, expect, it } from "vitest"

import { historyYears, yearEndDue } from "@/features/scout/helpers/year-end"

describe("yearEndDue", () => {
  it("is closed before midnight in Istanbul on 31 December", () => {
    expect(yearEndDue(new Date("2026-12-31T20:59:59Z"))).toBeNull()
  })

  it("opens at midnight in Istanbul", () => {
    expect(yearEndDue(new Date("2026-12-31T21:00:00Z"))).toBe(2026)
  })

  it("stays open into 1 January (UTC) for the same year", () => {
    expect(yearEndDue(new Date("2027-01-01T10:00:00Z"))).toBe(2026)
  })

  it("closes a day after the cutoff", () => {
    expect(yearEndDue(new Date("2027-01-01T20:59:59Z"))).toBe(2026)
    expect(yearEndDue(new Date("2027-01-01T21:00:00Z"))).toBeNull()
  })

  it("is closed for the rest of the year", () => {
    expect(yearEndDue(new Date("2026-12-03T12:00:00Z"))).toBeNull()
    expect(yearEndDue(new Date("2027-06-15T12:00:00Z"))).toBeNull()
  })

  it("never opens for a year before the first card year", () => {
    expect(yearEndDue(new Date("2025-12-31T22:00:00Z"))).toBeNull()
  })

  it("opens again for later years", () => {
    expect(yearEndDue(new Date("2027-12-31T23:00:00Z"))).toBe(2027)
  })
})

describe("historyYears", () => {
  it("lists only 2026 this year", () => {
    expect(historyYears(new Date("2026-12-03T12:00:00Z"))).toEqual([2026])
  })

  it("adds each new year, newest first", () => {
    expect(historyYears(new Date("2028-03-01T12:00:00Z"))).toEqual([2028, 2027, 2026])
  })
})
