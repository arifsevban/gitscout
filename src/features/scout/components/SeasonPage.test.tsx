import type * as TanStackRouter from "@tanstack/react-router"
import { screen, waitFor } from "@testing-library/react"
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
  // A past season keeps the report but carries its own year.
  useSeason: (_username: string, year?: number) => ({
    data: year ? { ...REPORT, season: { ...REPORT.season, year } } : REPORT
  })
}))
const trackRecapEventOnce = vi.fn()
vi.mock("@/lib/analytics", () => ({
  trackRecapEventOnce: (...args: unknown[]) => trackRecapEventOnce(...args)
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))
vi.mock("@/features/scout/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/scout/components/PlayerCard", () => ({ PlayerCard: () => null }))
// Records what the page hands the story, so a test can check how it starts.
const storyProps = vi.fn()
vi.mock("@/features/scout/components/SeasonStory", () => ({
  SeasonStory: (props: { onClose: () => void; startMuted?: boolean }) => {
    storyProps(props)
    return (
      <div role="dialog" aria-label="story">
        <button type="button" onClick={props.onClose}>
          close story
        </button>
      </div>
    )
  }
}))
vi.mock("@/features/scout/components/SeasonCardPanel", () => ({ SeasonCardPanel: () => null }))
// "Watch my recap" on the recap's home page asks for the story through the history entry.
let autoplay = false
vi.mock("@/features/scout/hooks/use-recap-autoplay", () => ({ useRecapAutoplay: () => autoplay }))
// Whether the person moved around the site before landing here, rather than opening a shared link.
let canGoBack = false
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof TanStackRouter>()),
  useCanGoBack: () => canGoBack
}))

function renderPage(year?: number) {
  return renderWithProviders(<SeasonPage username="octocat" year={year} />, {
    route: { path: "/{-$lang}/u/$username_/recap" },
    initialPath: "/u/octocat/recap"
  })
}

describe("SeasonPage", () => {
  beforeEach(() => {
    window.scrollTo = () => {}
    localStorage.clear()
    vi.restoreAllMocks()
    trackRecapEventOnce.mockClear()
    storyProps.mockClear()
    autoplay = false
    canGoBack = false
  })

  it("opens the story on arrival and records it once", async () => {
    renderPage()
    expect(await screen.findByRole("dialog", { name: "story" })).toBeInTheDocument()
    expect(trackRecapEventOnce).toHaveBeenCalledWith(2026, {
      name: "recap_story_opened",
      login: "octocat",
      from: "button"
    })
  })

  it("keeps the title and card in the page under the story, without the folded report", async () => {
    const { container } = renderPage()
    await screen.findByRole("dialog", { name: "story" })
    expect(container.querySelector("h1")).toHaveTextContent("The Octocat")
    expect(container.querySelector("details")).toBeNull()
  })

  it("starts quiet on a shared link opened cold", async () => {
    renderPage()
    await screen.findByRole("dialog", { name: "story" })
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ startMuted: true }))
  })

  it("starts with sound after moving around the site", async () => {
    canGoBack = true
    renderPage()
    await screen.findByRole("dialog", { name: "story" })
    expect(storyProps).toHaveBeenLastCalledWith(expect.objectContaining({ startMuted: false }))
  })

  it("goes back where the person came from when the story closes", async () => {
    canGoBack = true
    const user = userEvent.setup()
    const { history } = renderPage()
    const back = vi.spyOn(history, "back").mockImplementation(() => {})
    await user.click(await screen.findByRole("button", { name: "close story" }))
    expect(back).toHaveBeenCalledOnce()
  })

  it("goes on to the recap's home page when a shared link's story closes", async () => {
    const user = userEvent.setup()
    const { history } = renderPage()
    await user.click(await screen.findByRole("button", { name: "close story" }))
    await waitFor(() => expect(history.location.pathname).toBe("/recap"))
  })

  it("stays on a past season's page when its story closes, with focus on the play button", async () => {
    const user = userEvent.setup()
    const { history } = renderPage(2025)
    await user.click(await screen.findByRole("button", { name: "close story" }))
    expect(screen.queryByRole("dialog", { name: "story" })).toBeNull()
    expect(history.location.pathname).toBe("/u/octocat/recap")
    expect(screen.getByRole("button", { name: "Watch the recap" })).toHaveFocus()
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument()
  })

  it("leads back to the recap's home page, not the profile", async () => {
    renderPage()
    const back = await screen.findByRole("link", { name: "2026 recap" })
    expect(back).toHaveAttribute("href", "/recap")
  })

  it('starts the story at once when opened from "Watch my recap"', async () => {
    autoplay = true
    canGoBack = true
    renderPage()
    expect(await screen.findByRole("dialog", { name: "story" })).toBeInTheDocument()
  })
})
