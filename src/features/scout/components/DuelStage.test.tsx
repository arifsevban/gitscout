import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { getPlayer } from "@/features/scout/api/players.functions"
import { DuelStage } from "@/features/scout/components/DuelStage"
import type { ListPlayer, PlayerDetail } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

vi.mock("@/features/scout/api/players.functions", () => ({
  getPlayer: vi.fn()
}))
vi.mock("@/features/scout/api/home-top.functions", () => ({}))
vi.mock("@/features/scout/api/player-list.functions", () => ({}))

const stat = (key: string, value: number) => ({ key, value })

function makePlayer(login: string, name: string): ListPlayer {
  return {
    login,
    name,
    avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
    club: null,
    position: "Backend",
    ovr: 82,
    ovrExact: 82,
    rarity: "gold",
    title: { stat: "act", rarity: "gold", variant: 0 },
    stats: {
      act: stat("act", 80),
      imp: stat("imp", 81),
      com: stat("com", 82),
      rep: stat("rep", 83),
      con: stat("con", 84),
      exp: stat("exp", 85)
    },
    year: { commits: 200, prs: 20, reviews: 10, issues: 5, activeDays: 100, longestStreak: 14 },
    career: { followers: 100, stars: 500, contributions: 1000 },
    badges: [],
    fetchedAt: "2026-11-29T00:00:00Z"
  } as unknown as ListPlayer
}

const LEFT = makePlayer("octocat", "The Octocat")
const RIVAL = makePlayer("ada", "Ada Lovelace")

describe("DuelStage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getPlayer).mockResolvedValue({
      ...LEFT,
      similar: [RIVAL]
    } as unknown as PlayerDetail)
  })

  it("renders DuelEmptySide as a focusable button that moves focus to the empty input without taking its label", async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <label htmlFor="duel-right">Developer 2</label>
        <input id="duel-right" type="text" />
        <DuelStage
          left={LEFT}
          right={null}
          preselectedLogin="octocat"
          isChallenge
          inputIds={{ left: "duel-left", right: "duel-right" }}
          onPick={vi.fn()}
          action={null}
        />
      </>
    )

    const input = screen.getByRole("textbox", { name: "Developer 2" })
    const slotButton = screen.getByRole("button", {
      name: "Type your username and your card lands here"
    })

    await user.click(slotButton)
    expect(input).toHaveFocus()
  })

  it("lists suggested rivals and picks one on click", async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    renderWithProviders(
      <DuelStage
        left={LEFT}
        right={null}
        preselectedLogin="octocat"
        isChallenge={false}
        inputIds={{ left: "duel-left", right: "duel-right" }}
        onPick={onPick}
        action={null}
      />
    )

    const rivalButton = await screen.findByRole("button", {
      name: "Pick Ada Lovelace as the rival"
    })
    await user.click(rivalButton)
    expect(onPick).toHaveBeenCalledWith("right", RIVAL)
  })
})
