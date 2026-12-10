import { describe, expect, it } from "vitest"

import { pageCachePolicy, withoutUnknownSearch } from "@/helpers/cacheable-page"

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

describe("withoutUnknownSearch", () => {
  const clean = (address: string) => withoutUnknownSearch(new URL(address, "https://gitscout.io"))

  it.each([
    "/u/torvalds",
    "/leaderboard?sort=ovr&pos=frontend,backend",
    "/vs?left=a&challenge=1",
    "/leaderboard?limit=300",
    "/settings?x=1"
  ])("leaves %s alone", (address) => {
    expect(clean(address)).toBeNull()
  })

  it.each([
    ["/u/torvalds?utm_source=x", "/u/torvalds"],
    ["/tr?fbclid=abc&top=world", "/tr?top=world"],
    ["/leaderboard?pos=frontend,backend&x=1", "/leaderboard?pos=frontend,backend"],
    ["/vs/a/b?ref=readme", "/vs/a/b"],
    ["/about?%E0=1", "/about"],
    ["/tr/u/torvalds/recap?s=languages&v=2", "/tr/u/torvalds/recap?s=languages"],
    ["/leaderboard?sort=act&limit=250", "/leaderboard?sort=act&limit=300"],
    ["/tr?limit=100000", "/tr?limit=5000"],
    ["/leaderboard?limit=5&sort=act", "/leaderboard?sort=act"],
    ["/leaderboard?limit=abc", "/leaderboard"]
  ])("moves %s to %s", (address, expected) => {
    const url = clean(address)
    expect(url && `${url.pathname}${url.search}`).toBe(expected)
  })
})
