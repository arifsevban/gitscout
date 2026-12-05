import { describe, expect, it } from "vitest"

import { weekGrid } from "@/features/scout/helpers/week-grid"

describe("weekGrid", () => {
  it("uses more columns in a wide box", () => {
    expect(weekGrid(53, 360, 300, 8).columns).toBeGreaterThan(7)
  })

  it("uses fewer columns in a tall box", () => {
    expect(weekGrid(53, 200, 600, 8).columns).toBeLessThanOrEqual(7)
  })

  it("never draws squares past the box", () => {
    const { columns, size } = weekGrid(53, 360, 300, 8)
    const rows = Math.ceil(53 / columns)
    expect(columns * size + (columns - 1) * 8).toBeLessThanOrEqual(360.01)
    expect(rows * size + (rows - 1) * 8).toBeLessThanOrEqual(300.01)
  })

  it("adds columns instead of growing past the size cap", () => {
    const { columns, size } = weekGrid(49, 327, 400, 6, 28)
    expect(columns).toBeGreaterThan(7)
    expect(size).toBeLessThan(34)
  })
})
