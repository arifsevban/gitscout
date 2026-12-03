import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { SeasonStory } from "@/features/scout/components/SeasonStory"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import en from "@/messages/en.json"
import tr from "@/messages/tr.json"

const screenSaver = {
  capturing: null as number | null,
  failed: false,
  shareReady: false,
  save: vi.fn(),
  share: vi.fn()
}
vi.mock("@/features/scout/hooks/use-story-screen", () => ({
  useStoryScreen: () => ({ ...screenSaver, stillRef: { current: null } })
}))

const stat = (key: string, value: number) => ({ key, value })

const CARD = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  position: "Backend",
  ovr: 78,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  positionBreakdown: { languages: [] },
  stats: {
    act: stat("act", 80),
    imp: stat("imp", 60),
    com: stat("com", 55),
    rep: stat("rep", 70),
    con: stat("con", 75),
    exp: stat("exp", 70)
  }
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
    weeks: Array.from({ length: 48 }, (_, index) => ({
      start: `2026-${String(Math.floor(index / 4) + 1).padStart(2, "0")}-0${(index % 4) + 1}`,
      count: 10
    })),
    activeWeeks: 48,
    longestStreak: 12,
    longestBreak: 4,
    weekendShare: 0.2,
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

function mockReducedMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
  )
}

function renderStory(onClose = vi.fn(), initialIndex?: number) {
  const rendered = render(
    <SeasonStory
      initialIndex={initialIndex}
      report={REPORT}
      voice="own"
      occasion={null}
      onClose={onClose}
      shareInput={{
        card: CARD,
        season: REPORT.season,
        standing: REPORT.standing,
        final: false
      }}
      onOpenReport={vi.fn()}
    />
  )
  return { ...rendered, onClose }
}

describe("SeasonStory", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  beforeAll(() => {
    // jsdom has no ResizeObserver; the card's size isn't under test here.
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  it("opens focused and steps through the screens with the arrow keys", async () => {
    const user = userEvent.setup()
    renderStory()

    expect(screen.getByRole("dialog")).toHaveFocus()
    // open, volume, weekday, rhythm, finale: no month, career, languages, place or rival here.
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 5:/)

    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 5:/)
    expect(screen.getByText("contributions")).toBeInTheDocument()

    await user.keyboard("{ArrowLeft}{ArrowLeft}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 5:/)
  })

  it("pauses with Space and closes with Escape", async () => {
    const user = userEvent.setup()
    const { onClose } = renderStory()

    await user.keyboard(" ")
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("keeps the keys working after the replay button it focused goes away", async () => {
    const user = userEvent.setup()
    renderStory()

    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 5 of 5:/)

    await user.click(screen.getByRole("button", { name: "Watch again" }))
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 1 of 5:/)
    expect(screen.getByRole("dialog")).toHaveFocus()

    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 2 of 5:/)
  })

  it("runs each screen's timer for its own length, and not at all under reduced motion", () => {
    const { container, unmount } = renderStory()
    const bar = container.querySelector<HTMLElement>(".season-story-progress")
    expect(bar?.style.animationDuration).toBe("6000ms")
    unmount()

    mockReducedMotion(true)
    const reduced = renderStory()
    expect(reduced.container.querySelector(".season-story-progress")).toBeNull()
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull()
  })

  it("speaks to the owner and to everyone else in its own words", () => {
    expect(tr.season_story_rival_title_other).not.toBe(tr.season_story_rival_title_own)
    expect(en.season_story_rival_title_other).not.toBe(en.season_story_rival_title_own)
    expect(tr.season_story_career_record_other).not.toBe(tr.season_story_career_record_own)
  })

  it("opens on the screen a preview asked for", () => {
    renderStory(vi.fn(), 2)
    expect(screen.getByRole("status")).toHaveTextContent(/^Screen 3 of 5:/)
  })

  it("saves the screen on show, holding the story while it does", async () => {
    const user = userEvent.setup()
    const { unmount } = renderStory()
    await user.click(screen.getByRole("button", { name: "Save this screen" }))
    expect(screenSaver.save).toHaveBeenCalledWith(0, "open")
    unmount()

    screenSaver.capturing = 0
    const saving = renderStory()
    expect(screen.getByRole("button", { name: "Saving this screen…" })).toBeDisabled()
    const bar = saving.container.querySelector<HTMLElement>(".season-story-progress")
    expect(bar?.style.animationPlayState).toBe("paused")
    screenSaver.capturing = null
  })

  it("remembers the recap as watched once the last screen is reached", async () => {
    localStorage.clear()
    const user = userEvent.setup()
    renderStory()
    expect(localStorage.getItem("gitscout-recap-watched")).toBeNull()
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}")
    expect(JSON.parse(localStorage.getItem("gitscout-recap-watched") ?? "{}")).toEqual({
      "octocat:2026": true
    })
  })

  it("doesn't count a story opened on its last preview as watched", () => {
    localStorage.clear()
    renderStory(vi.fn(), 4)
    expect(localStorage.getItem("gitscout-recap-watched")).toBeNull()
  })
})
