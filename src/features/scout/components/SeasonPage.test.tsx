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
  fieldRank: { position: "Backend", rank: 900, total: 1000, country: null },
  rival: null,
  rivalLocal: false,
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
vi.mock("@/features/scout/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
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
// "Watch my recap" on the recap's home page asks for the story through the history entry.
let autoplay = false
vi.mock("@/features/scout/hooks/use-recap-autoplay", () => ({ useRecapAutoplay: () => autoplay }))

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
    // The page offers watching and sharing; saving happens screen by screen inside the story.
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /download|save/i })).toBeNull()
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

  it("shows no story previews: the story opens only from its button", async () => {
    renderPage()
    await screen.findByRole("button", { name: "Watch the recap" })
    expect(screen.queryAllByRole("list")).toHaveLength(0)
  })

  it("records the story's opening once", async () => {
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

  it("leads back to the recap's home page, not the profile", async () => {
    renderPage()
    const back = await screen.findByRole("link", { name: "2026 recap" })
    expect(back).toHaveAttribute("href", "/recap")
  })

  it('starts the story at once when opened from "Watch my recap", counted as the button', async () => {
    trackRecapEventOnce.mockClear()
    autoplay = true
    try {
      renderPage()
      expect(await screen.findByRole("dialog", { name: "story" })).toBeInTheDocument()
      expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
        name: "recap_story_opened",
        login: "octocat",
        from: "button"
      })
    } finally {
      autoplay = false
    }
  })
})
