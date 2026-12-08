import { describe, expect, it } from "vitest"

import { pageCachePolicy } from "@/helpers/cacheable-page"

const DAY = 24 * 60 * 60

describe("pageCachePolicy", () => {
  it.each([
    "/u/torvalds",
    "/tr/u/Torvalds",
    "/u/torvalds/",
    "/u/torvalds/recap",
    "/tr/u/torvalds/recap/"
  ])("keeps the player page %s for a month under its tag", (path) => {
    expect(pageCachePolicy(path)).toEqual({ maxAgeSeconds: 31 * DAY, tags: ["player-torvalds"] })
  })

  it("tags a duel with both players", () => {
    expect(pageCachePolicy("/tr/vs/a/B")).toEqual({
      maxAgeSeconds: 7 * DAY,
      tags: ["player-a", "player-b"]
    })
  })

  it.each([
    "/",
    "/tr",
    "/leaderboard",
    "/tr/leaderboard",
    "/top",
    "/top/turkiye",
    "/vs",
    "/special-cards",
    "/hall-of-fame",
    "/github-stars",
    "/league/c/vercel"
  ])("keeps the list %s for a week", (path) => {
    expect(pageCachePolicy(path)).toEqual({ maxAgeSeconds: 7 * DAY, tags: [] })
  })

  it.each(["/about", "/tr/privacy", "/rating/"])("keeps the text page %s for 30 days", (path) => {
    expect(pageCachePolicy(path)).toEqual({ maxAgeSeconds: 30 * DAY, tags: [] })
  })

  it.each([
    // A redirect to each person's own report, so it can never be shared between people.
    "/season",
    "/tr/season",
    "/tr/u/torvalds/season",
    "/recap",
    "/tr/recap",
    "/u/torvalds/recap/x",
    "/u/a/b/recap",
    "/u//recap",
    "/settings",
    "/tr/login",
    "/league",
    "/league/abc",
    "/league/c",
    "/risers",
    "/auth/callback",
    "/api/top.json",
    "/_serverFn/x",
    "/trx"
  ])("never keeps %s", (path) => {
    expect(pageCachePolicy(path)).toBeNull()
  })
})
