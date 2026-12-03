import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { RecapShareButton } from "@/features/scout/components/RecapShareButton"
import { computeSeason } from "@/features/scout/helpers/season"
import type { SeasonShareInput } from "@/features/scout/helpers/season-share-text"

const trackEvent = vi.fn()
vi.mock("@/lib/analytics", () => ({ trackEvent: (...args: unknown[]) => trackEvent(...args) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const season = computeSeason({
  calendar: Array.from({ length: 30 }, (_, index) => ({
    date: `2026-03-${String(index + 1).padStart(2, "0")}`,
    count: 5
  })),
  yearly: [{ year: 2026, total: 150 }]
})
if (!season) throw new Error("The fixture should make a season")

const INPUT: SeasonShareInput = {
  card: { login: "octocat", ovr: 78, rarity: "gold", position: "Backend" },
  season,
  standing: { pool: { scope: "all" }, size: 0, aheadShare: 0 },
  final: false
}

describe("RecapShareButton", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    trackEvent.mockClear()
  })

  it("offers X, LinkedIn and copying on a desktop, and copies the longer text", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue()
    render(<RecapShareButton input={INPUT} variant="page" />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    expect(screen.getByRole("button", { name: "Share on X" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Share on LinkedIn" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Copy text" }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/u/octocat/recap"))
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_shared",
      login: "octocat",
      target: "copy_linkedin"
    })
  })

  it("opens the phone's share sheet with the text and link", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "share", { configurable: true, value: share })
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} variant="story" />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining("/u/octocat/recap") })
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_shared",
      login: "octocat",
      target: "native"
    })
    expect(screen.queryByRole("button", { name: "Copy text" })).toBeNull()
  })
})
