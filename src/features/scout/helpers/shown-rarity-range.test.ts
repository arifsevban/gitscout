import { describe, expect, it } from "vitest"

import {
  RATING_CEILING,
  RATING_FLOOR,
  shownRarityRange
} from "@/features/scout/helpers/shown-rarity-range"

describe("shownRarityRange", () => {
  it("starts the lowest tier at the display curve's floor", () => {
    expect(RATING_FLOOR).toBe(30)
    expect(RATING_CEILING).toBe(99)
    expect(shownRarityRange("bronze")).toBe("30–64")
    expect(shownRarityRange("silver")).toBe("65–74")
    expect(shownRarityRange("gold")).toBe("75–89")
    expect(shownRarityRange("icon")).toBe("90+")
  })
})
