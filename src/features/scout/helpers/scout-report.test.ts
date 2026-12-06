import { describe, expect, it } from "vitest"

import {
  activeWeeks,
  bestOwnRepo,
  isMostlyPrivate,
  nextTier,
  peerGaps,
  privateShare,
  scoutBand,
  teamSplit,
  topShare
} from "@/features/scout/helpers/scout-report"

describe("scoutBand", () => {
  it.each([
    [99, "top"],
    [85, "top"],
    [84, "gold"],
    [75, "gold"],
    [74, "silver"],
    [65, "silver"],
    [64, "bronze"],
    [50, "bronze"],
    [49, "starter"]
  ])("puts %i in the %s band", (ovr, band) => {
    expect(scoutBand(ovr)).toBe(band)
  })
})

describe("nextTier", () => {
  it("counts the points to the next tier however far it is", () => {
    expect(nextTier(66)).toEqual({ rarity: "gold", left: 9 })
    expect(nextTier(79)).toEqual({ rarity: "icon", left: 11 })
    expect(nextTier(92)).toBeNull()
  })
})

describe("topShare", () => {
  it("names the top share only for an upper-half, non-zero placing", () => {
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.89 })).toBe(11)
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.999 })).toBe(1)
    expect(topShare({ key: "stars", value: 120, aheadShare: 0.4 })).toBeNull()
    // A zero ties with many others and lands mid-table; it isn't a strength.
    expect(topShare({ key: "stars", value: 0, aheadShare: 0.6 })).toBeNull()
    expect(topShare({ key: "stars", value: 5, aheadShare: null })).toBeNull()
    expect(topShare(undefined)).toBeNull()
  })
})

describe("activeWeeks", () => {
  it("counts the weeks with a contribution", () => {
    expect(activeWeeks([0, 3, 0, 1])).toEqual({ active: 2, of: 4 })
    expect(activeWeeks(undefined)).toBeNull()
  })
})

describe("teamSplit", () => {
  const style = { repos: 5, top: null, topCommits: 0, private: 0, capped: false }

  it("leans by the personal notes' cut-offs", () => {
    expect(teamSplit({ ...style, commits: 100, own: 85 })).toEqual({ ownPct: 85, lean: "own" })
    expect(teamSplit({ ...style, commits: 100, own: 20 })).toEqual({ ownPct: 20, lean: "team" })
    expect(teamSplit({ ...style, commits: 100, own: 50 })).toEqual({ ownPct: 50, lean: "mixed" })
  })

  it("says nothing on too few public commits", () => {
    expect(teamSplit({ ...style, commits: 19, own: 19 })).toBeNull()
    expect(teamSplit(undefined)).toBeNull()
  })
})

describe("bestOwnRepo", () => {
  it("skips organisation repos", () => {
    const repos = [
      { fullName: "org/big", stars: 900, forks: 1, language: null, isOrg: true },
      { fullName: "ada/small", stars: 12, forks: 0, language: null, isOrg: false }
    ]
    expect(bestOwnRepo(repos)?.fullName).toBe("ada/small")
    expect(bestOwnRepo(repos.slice(0, 1))).toBeNull()
  })
})

describe("peerGaps", () => {
  it("lists where near rivals are furthest ahead", () => {
    const peers = {
      min: 80,
      max: 85,
      position: null,
      count: 40,
      rows: [
        { key: "prs" as const, value: 90, average: 100 },
        { key: "reviews" as const, value: 10, average: 120 },
        { key: "commits" as const, value: 900, average: 800 }
      ]
    }
    expect(peerGaps(peers).map((row) => row.key)).toEqual(["reviews", "prs"])
    expect(peerGaps(null)).toEqual([])
  })
})

describe("privateShare", () => {
  const style = { commits: 0, own: 0, repos: 0, top: null, topCommits: 0, capped: false }

  it("is the private share of the year's weekly total, capped at 100", () => {
    expect(privateShare([10, 30], { ...style, private: 10 })).toBe(25)
    expect(privateShare([10], { ...style, private: 40 })).toBe(100)
    expect(privateShare([10], { ...style, private: 0 })).toBeNull()
    expect(privateShare(undefined, { ...style, private: 5 })).toBeNull()
  })

  it("reads half or more as mostly private", () => {
    expect(isMostlyPrivate(50)).toBe(true)
    expect(isMostlyPrivate(49)).toBe(false)
    expect(isMostlyPrivate(null)).toBe(false)
  })
})
