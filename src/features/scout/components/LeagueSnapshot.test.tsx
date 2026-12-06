import { queryOptions } from "@tanstack/react-query"
import { screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { LeagueSnapshot } from "@/features/scout/components/LeagueSnapshot"
import type { League, LeagueMember } from "@/features/scout/types/league.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

const member = (login: string, rank: number, points: number | null): LeagueMember => ({
  login,
  rank,
  points,
  // The row only reads these fields.
  player: { login, name: login.toUpperCase(), avatarUrl: "", ovr: 80, rarity: "gold" } as ListPlayer
})

const LEAGUE: League = {
  code: "a24jtpf9ua",
  name: "Kod Sevenler",
  ownerLogin: "ayse",
  successor: null,
  month: "2026-12-01",
  daysLeft: 28,
  full: false,
  champions: [],
  members: [
    member("ayse", 1, 120),
    member("mehmet", 2, 90),
    member("zeynep", 3, 60),
    member("ali", 4, 30),
    member("can", 5, 20),
    member("deniz", 6, null)
  ]
}

vi.mock("@/features/scout/api/league.queries", () => ({
  leagueQueryOptions: (code: string) =>
    queryOptions({ queryKey: ["league", code], queryFn: () => Promise.resolve(LEAGUE) })
}))

describe("LeagueSnapshot", () => {
  it("shows the person's own league: name, days left, top five and a link to the full table", async () => {
    renderWithProviders(<LeagueSnapshot code={LEAGUE.code} viewerLogin="Zeynep" />, {
      route: { path: "/{-$lang}/league" },
      initialPath: "/league"
    })

    const card = await screen.findByRole("region", { name: "Kod Sevenler" })
    expect(within(card).getByText(/Members: 6 · Days left this month: 28/)).toBeInTheDocument()
    expect(within(card).getAllByRole("listitem")).toHaveLength(5)
    expect(within(card).queryByText("DENIZ")).not.toBeInTheDocument()
    // The viewer's own row is marked, whatever the case of the login.
    expect(within(card).getByText("ZEYNEP").parentElement).toHaveTextContent(/you/i)
    expect(within(card).getByRole("link", { name: /open the full table/i })).toHaveAttribute(
      "href",
      "/league/a24jtpf9ua"
    )
  })
})
