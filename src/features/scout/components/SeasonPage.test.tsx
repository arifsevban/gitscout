import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SeasonPage } from "@/features/scout/components/SeasonPage"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import { renderWithProviders } from "@/test/render"

const CARD = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  position: "Backend",
  ovr: 78,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  positionBreakdown: { languages: [] }
} as unknown as ListPlayer

const REPORT = {
  player: CARD,
  card: CARD,
  season: {
    year: 2026,
    through: "2026-12-02",
    contributions: 900,
    previous: 600,
    reviews: null,
    activeDays: 150,
    daysCounted: 336,
    weeks: [{ start: "2026-01-01", count: 10 }],
    activeWeeks: 1,
    longestStreak: 12,
    longestBreak: 0,
    weekendShare: null,
    peakWeek: null,
    monthly: Array.from({ length: 12 }, () => 0),
    bestMonth: null,
    weekdays: [10, 20, 30, 40, 50, 60, 70]
  },
  final: false,
  generatedAt: "2026-12-02T00:00:00Z",
  career: [{ year: 2026, total: 900 }],
  standing: { pool: { scope: "all" }, size: 0, aheadShare: 0 },
  ranking: { overall: 900, total: 1000, country: null },
  rival: null,
  languageRank: null
} as unknown as SeasonReport

vi.mock("@/features/scout/hooks/use-season", () => ({
  useSeason: () => ({ data: REPORT })
}))
const trackRecapEventOnce = vi.fn()
vi.mock("@/lib/analytics", () => ({
  trackRecapEventOnce: (...args: unknown[]) => trackRecapEventOnce(...args)
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))
vi.mock("@/features/scout/hooks/use-card-download", () => ({
  useCardDownload: () => ({ cardRef: { current: null }, download: vi.fn(), isDownloading: false })
}))
vi.mock("@/features/scout/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/scout/components/SeasonStoryStrip", () => ({
  SeasonStoryStrip: () => <ol aria-label="previews" />
}))
vi.mock("@/features/scout/components/SeasonShareImage", () => ({ SeasonShareImage: () => null }))
vi.mock("@/features/scout/components/SeasonShareSection", () => ({
  SeasonShareSection: () => null
}))
vi.mock("@/features/scout/components/PlayerCard", () => ({ PlayerCard: () => null }))
vi.mock("@/features/scout/components/SeasonStory", () => ({
  SeasonStory: ({ onClose, onOpenReport }: { onClose: () => void; onOpenReport: () => void }) => (
    <div role="dialog" aria-label="story">
      <button type="button" onClick={onClose}>
        close story
      </button>
      <button type="button" onClick={onOpenReport}>
        open report
      </button>
    </div>
  )
}))
vi.mock("@/features/scout/components/SeasonCardPanel", () => ({ SeasonCardPanel: () => null }))

function renderPage() {
  return renderWithProviders(<SeasonPage username="octocat" />, {
    route: { path: "/{-$lang}/u/$username_/recap" },
    initialPath: "/u/octocat/recap"
  })
}

describe("SeasonPage", () => {
  beforeEach(() => {
    window.scrollTo = () => {}
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it("opens on the page itself; the story waits for the button", async () => {
    const user = userEvent.setup()
    renderPage()

    const play = await screen.findByRole("button", { name: "Watch the recap" })
    expect(screen.queryByRole("dialog")).toBeNull()

    await user.click(play)
    expect(screen.getByRole("dialog", { name: "story" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "close story" }))
    expect(screen.queryByRole("dialog", { name: "story" })).toBeNull()
    expect(play).toHaveFocus()
    // jsdom can't record MP4, so the page offers only the story image.
    expect(screen.queryByRole("button", { name: /download video/i })).toBeNull()
    expect(screen.getByRole("button", { name: "Save story image" })).toBeInTheDocument()
  })

  it("opens the folded report from the story and moves focus to it", async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const user = userEvent.setup()
    const { container } = renderPage()

    const play = await screen.findByRole("button", { name: "Watch the recap" })
    const report = container.querySelector("details")
    await user.click(play)
    expect(report?.open).toBe(false)
    // The numbers are in the page even while folded.
    expect(report).toHaveTextContent("All the numbers")

    await user.click(screen.getByRole("button", { name: "open report" }))
    expect(report?.open).toBe(true)
    expect(report?.querySelector("summary")).toHaveFocus()
  })

  it("keeps the story previews hidden until the story has been watched", async () => {
    renderPage()
    await screen.findByRole("button", { name: "Watch the recap" })
    expect(screen.queryByRole("list", { name: "previews" })).toBeNull()
  })

  it("shows the previews once this browser has watched the story to the end", async () => {
    localStorage.setItem("gitscout-recap-watched", JSON.stringify({ "octocat:2026": true }))
    renderPage()
    expect(await screen.findByRole("list", { name: "previews" })).toBeInTheDocument()
  })

  it("treats blocked storage as not watched", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    renderPage()
    await screen.findByRole("button", { name: "Watch the recap" })
    expect(screen.queryByRole("list", { name: "previews" })).toBeNull()
  })

  it("records the story's opening once, with where it was opened from", async () => {
    trackRecapEventOnce.mockClear()
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole("button", { name: "Watch the recap" }))
    expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
      name: "recap_story_opened",
      login: "octocat",
      from: "button"
    })
  })
})
