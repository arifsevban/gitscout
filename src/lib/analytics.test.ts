import { describe, expect, it, vi } from "vitest"

import { firstTimeThisSession } from "@/lib/analytics"

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }))
vi.mock("@/lib/site-analytics.functions", () => ({ recordEvent: vi.fn() }))

describe("firstTimeThisSession", () => {
  it("lets an event through once per session for the same key", () => {
    expect(firstTimeThisSession("recap_story:octocat:2026", sessionStorage)).toBe(true)
    expect(firstTimeThisSession("recap_story:octocat:2026", sessionStorage)).toBe(false)
    expect(firstTimeThisSession("recap_story:torvalds:2026", sessionStorage)).toBe(true)
  })

  it("remembers keys sent earlier in the session, as after a reload", () => {
    sessionStorage.setItem("gitscout-events-sent", JSON.stringify(["recap_video:octocat:2026"]))
    expect(firstTimeThisSession("recap_video:octocat:2026", sessionStorage)).toBe(false)
  })

  it("still sends once per page load without storage", () => {
    expect(firstTimeThisSession("recap_finale:octocat:2026", null)).toBe(true)
    expect(firstTimeThisSession("recap_finale:octocat:2026", null)).toBe(false)
  })

  it("sends when storage can't be read, once", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked")
      },
      setItem: vi.fn()
    } as unknown as Storage
    expect(firstTimeThisSession("recap_image:octocat:2026:page:share_image", broken)).toBe(true)
    expect(firstTimeThisSession("recap_image:octocat:2026:page:share_image", broken)).toBe(false)
  })
})
