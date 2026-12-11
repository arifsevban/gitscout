import { describe, expect, it } from "vitest"

import { nextRarity, rarityFloor } from "@/features/scout/helpers/next-rarity"

describe("nextRarity", () => {
  it("gives the next tier within three points", () => {
    expect(nextRarity(62)).toEqual({ rarity: "silver", min: 65, left: 3 })
    expect(nextRarity(74)).toEqual({ rarity: "gold", min: 75, left: 1 })
    expect(nextRarity(88)).toEqual({ rarity: "icon", min: 90, left: 2 })
  })

  it("stays quiet when the next tier is far", () => {
    expect(nextRarity(61)).toBeNull()
    expect(nextRarity(65)).toBeNull()
  })

  it("has nothing above the top tier", () => {
    expect(nextRarity(90)).toBeNull()
    expect(nextRarity(99)).toBeNull()
  })

  it("keeps a far goal for the owner", () => {
    expect(nextRarity(61, { always: true })).toEqual({ rarity: "silver", min: 65, left: 4 })
    expect(nextRarity(66, { always: true })).toEqual({ rarity: "gold", min: 75, left: 9 })
    expect(nextRarity(92, { always: true })).toBeNull()
  })
})

describe("rarityFloor", () => {
  it("is where the current tier starts", () => {
    expect(rarityFloor(40)).toBe(0)
    expect(rarityFloor(65)).toBe(65)
    expect(rarityFloor(80)).toBe(75)
  })
})
