import { describe, expect, it } from "vitest"

import { seasonLanguages } from "@/features/scout/helpers/season-languages"

describe("seasonLanguages", () => {
  it("weights each repo's language mix by the player's commits to it", () => {
    const shares = seasonLanguages([
      {
        languages: [
          { name: "Crystal", size: 900 },
          { name: "Shell", size: 100 }
        ],
        commits: 90
      },
      { languages: [{ name: "Python", size: 50 }], commits: 10 }
    ])
    expect(shares.map((language) => language.name)).toEqual(["Crystal", "Python", "Shell"])
    expect(shares[0]?.share).toBeCloseTo(0.81)
    expect(shares[1]?.share).toBeCloseTo(0.1)
    expect(shares[2]?.share).toBeCloseTo(0.09)
  })

  it("keeps one commit to a huge repo from deciding the year", () => {
    const shares = seasonLanguages([
      { languages: [{ name: "C", size: 1_000_000_000 }], commits: 1 },
      { languages: [{ name: "TypeScript", size: 10_000 }], commits: 99 }
    ])
    expect(shares[0]).toEqual({ name: "TypeScript", share: 0.99 })
  })

  it("leaves out repos without commits or code", () => {
    expect(
      seasonLanguages([
        { languages: [{ name: "Ruby", size: 5000 }], commits: 0 },
        { languages: [], commits: 12 }
      ])
    ).toEqual([])
  })
})
