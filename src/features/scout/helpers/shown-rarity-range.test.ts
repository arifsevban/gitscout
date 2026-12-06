import { describe, expect, it } from "vitest"

import { RATING_CEILING, RATING_FLOOR } from "@/features/scout/helpers/shown-rarity-range"

describe("rating bounds", () => {
  it("come from the display curve's ends", () => {
    expect(RATING_FLOOR).toBe(30)
    expect(RATING_CEILING).toBe(99)
  })
})
