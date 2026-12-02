import type { Ref } from "react"

import { act, screen } from "@testing-library/react"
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
    bestMonth: null
  },
  final: false,
  generatedAt: "2026-12-02T00:00:00Z",
  career: [{ year: 2026, total: 900 }],
  standing: { pool: { scope: "all" }, size: 0, aheadShare: 0 },
  ranking: { overall: 900, total: 1000, country: null },
  rival: null
} as unknown as SeasonReport

vi.mock("@/features/scout/hooks/use-season", () => ({
  useSeason: () => ({ data: REPORT })
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))
vi.mock("@/features/scout/hooks/use-card-download", () => ({
  useCardDownload: () => ({ cardRef: { current: null }, download: vi.fn(), isDownloading: false })
}))
vi.mock("@/features/scout/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/scout/components/SeasonShareImage", () => ({ SeasonShareImage: () => null }))
vi.mock("@/features/scout/components/SeasonShareSection", () => ({
  SeasonShareSection: () => null
}))
vi.mock("@/features/scout/components/PlayerCard", () => ({ PlayerCard: () => null }))
vi.mock("@/features/scout/components/SeasonCeremony", () => ({
  SeasonCeremony: ({ onClose }: { onClose: (how: "landed" | "skipped") => void }) => (
    <div role="dialog" aria-label="pack">
      <button type="button" onClick={() => onClose("landed")}>
        land
      </button>
      <button type="button" onClick={() => onClose("skipped")}>
        skip
      </button>
    </div>
  )
}))
vi.mock("@/features/scout/components/SeasonStory", () => ({
  SeasonStory: ({ onClose }: { onClose: () => void }) => (
    <div role="dialog" aria-label="story">
      <button type="button" onClick={onClose}>
        close story
      </button>
    </div>
  )
}))
vi.mock("@/features/scout/components/SeasonCardPanel", () => ({
  SeasonCardPanel: ({
    onPlayStory,
    playRef
  }: {
    onPlayStory: () => void
    playRef: Ref<HTMLButtonElement>
  }) => (
    <button ref={playRef} type="button" onClick={onPlayStory}>
      play story
    </button>
  )
}))

function renderPage() {
  return renderWithProviders(<SeasonPage username="octocat" />, {
    route: { path: "/{-$lang}/u/$username_/season" },
    initialPath: "/u/octocat/season"
  })
}

describe("SeasonPage", () => {
  beforeEach(() => {
    localStorage.clear()
    window.scrollTo = () => {}
  })

  it("goes on to the story a moment after the card lands", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderPage()

    await user.click(await screen.findByRole("button", { name: "land" }))
    expect(screen.queryByRole("dialog", { name: "story" })).toBeNull()

    act(() => {
      vi.advanceTimersByTime(900)
    })
    expect(screen.getByRole("dialog", { name: "story" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "close story" }))
    expect(screen.queryByRole("dialog", { name: "story" })).toBeNull()
    expect(screen.getByRole("button", { name: "play story" })).toHaveFocus()
    vi.useRealTimers()
  })

  it("goes straight to the report when the pack is skipped", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderPage()

    await user.click(await screen.findByRole("button", { name: "skip" }))
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.queryByRole("dialog", { name: "story" })).toBeNull()
    expect(screen.queryByRole("dialog", { name: "pack" })).toBeNull()
    vi.useRealTimers()
  })
})
