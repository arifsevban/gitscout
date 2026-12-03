import { describe, expect, it, vi } from "vitest"

import { firstTimeThisSession } from "@/lib/analytics"

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }))
vi.mock("@/lib/site-analytics.functions", () => ({
  recordEvent: vi.fn(() => Promise.resolve())
}))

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

describe("trackRecapEventOnce", () => {
  it("sends nothing for a past year's recap", async () => {
    const { track } = await import("@vercel/analytics")
    const { trackRecapEventOnce } = await import("@/lib/analytics")
    vi.mocked(track).mockClear()
    trackRecapEventOnce(2025, { name: "recap_video_downloaded", login: "octocat" })
    expect(track).not.toHaveBeenCalled()
    trackRecapEventOnce(2026, { name: "recap_video_downloaded", login: "octocat" })
    trackRecapEventOnce(2026, { name: "recap_video_downloaded", login: "octocat" })
    expect(track).toHaveBeenCalledOnce()
    expect(track).toHaveBeenCalledWith("recap_video_downloaded", { login: "octocat", year: 2026 })
  })
})
