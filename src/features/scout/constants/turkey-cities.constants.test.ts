import { describe, expect, it } from "vitest"

import { TURKEY_CITIES } from "@/features/scout/constants/turkey-cities.constants"
import { profileFormSchema } from "@/features/scout/schemas/profile.schema"

describe("TURKEY_CITIES", () => {
  it("lists all 81 provinces once", () => {
    expect(TURKEY_CITIES).toHaveLength(81)
    expect(new Set(TURKEY_CITIES).size).toBe(81)
  })

  it("only holds names the city rule accepts unchanged", () => {
    for (const city of TURKEY_CITIES) {
      expect(profileFormSchema.shape.city.parse(city)).toBe(city)
    }
  })
})
