import { fireEvent, render, screen, waitFor } from "@testing-library/react"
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
    vi.restoreAllMocks()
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
    await waitFor(() => expect(trackEvent).toHaveBeenCalledOnce())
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

  it("focuses the first choice, and closes on Esc without closing what is around it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const user = userEvent.setup()
    const outer = vi.fn()
    render(
      <div onKeyDown={outer}>
        <RecapShareButton input={INPUT} variant="story" />
      </div>
    )
    const button = screen.getByRole("button", { name: "Share" })
    await user.click(button)
    expect(screen.getByRole("button", { name: "Share on X" })).toHaveFocus()

    fireEvent.keyDown(screen.getByRole("button", { name: "Share on X" }), { key: "Escape" })
    expect(screen.queryByRole("button", { name: "Share on X" })).toBeNull()
    expect(button).toHaveFocus()
    expect(outer).not.toHaveBeenCalled()
  })

  it("copies the text before opening LinkedIn's share page straight away", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    const calls: string[] = []
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(() => {
      calls.push("copy")
      return Promise.resolve()
    })
    const open = vi.spyOn(window, "open").mockImplementation(() => {
      calls.push("open")
      return null
    })
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} variant="page" />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Share on LinkedIn" }))
    expect(calls).toEqual(["copy", "open"])
    expect(open).toHaveBeenCalledWith(
      expect.stringContaining("https://www.linkedin.com/sharing/share-offsite/"),
      "_blank",
      "noopener,noreferrer"
    )
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_shared",
      login: "octocat",
      target: "linkedin"
    })
  })

  it("still opens LinkedIn when the text can't be copied", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"))
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} variant="page" />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    await user.click(screen.getByRole("button", { name: "Share on LinkedIn" }))
    expect(open).toHaveBeenCalledOnce()
  })

  it("does nothing more when the phone's share sheet is closed", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }))
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"))
    Object.defineProperty(navigator, "share", { configurable: true, value: share })
    const user = userEvent.setup()
    render(<RecapShareButton input={INPUT} variant="story" />)

    await user.click(screen.getByRole("button", { name: "Share" }))
    expect(share).toHaveBeenCalledOnce()
    expect(trackEvent).not.toHaveBeenCalled()
    expect(screen.queryByRole("button", { name: "Copy text" })).toBeNull()
  })
})
