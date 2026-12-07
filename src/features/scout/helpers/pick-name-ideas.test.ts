import { describe, expect, it } from "vitest"

import { pickNameIdeas } from "@/features/scout/helpers/pick-name-ideas"

describe("pickNameIdeas", () => {
  const list = "Kankalar, Gece Kuşları, Çaycılar, Bug Avcıları, Merge Mafyası"

  it("picks the asked number of different names from the list", () => {
    const names = pickNameIdeas(list, 3)
    expect(names).toHaveLength(3)
    expect(new Set(names).size).toBe(3)
    for (const name of names) expect(list.split(", ")).toContain(name)
  })

  it("changes the pick with the random source", () => {
    const first = pickNameIdeas(list, 3, () => 0)
    const second = pickNameIdeas(list, 3, () => 0.99)
    expect(first).not.toEqual(second)
  })

  it("returns the whole list when it is shorter than the count", () => {
    expect(pickNameIdeas("Kankalar, Çaycılar", 3)).toHaveLength(2)
  })
})
