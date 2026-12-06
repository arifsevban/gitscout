import { describe, expect, it } from "vitest"

import { isCacheablePage } from "@/helpers/cacheable-page"

describe("isCacheablePage", () => {
  it.each([
    "/",
    "/tr",
    "/leaderboard",
    "/tr/leaderboard",
    "/top",
    "/top/turkiye",
    "/vs",
    "/vs/a/b",
    "/special-cards",
    "/hall-of-fame",
    "/tr/hall-of-fame",
    "/github-stars",
    "/tr/github-stars",
    "/about",
    "/privacy",
    "/tr/privacy",
    "/rating",
    "/tr/rating",
    "/u/torvalds/recap",
    "/tr/u/torvalds/recap",
    "/u/torvalds/recap/"
  ])("keeps %s", (path) => {
    expect(isCacheablePage(path)).toBe(true)
  })

  it.each([
    "/u/torvalds",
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
    "/auth/callback",
    "/api/top.json",
    "/_serverFn/x",
    "/trx"
  ])("never keeps %s", (path) => {
    expect(isCacheablePage(path)).toBe(false)
  })
})
