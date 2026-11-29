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
    "/about",
    "/tr/season"
  ])("keeps %s", (path) => {
    expect(isCacheablePage(path)).toBe(true)
  })

  it.each([
    "/u/torvalds",
    "/tr/u/torvalds/season",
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
