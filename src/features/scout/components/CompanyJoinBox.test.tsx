import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { CompanyJoinBox } from "@/features/scout/components/CompanyJoinBox"
import type { CompanyLeague } from "@/features/scout/types/league.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useStartGithubLogin: vi.fn()
}))

const league: CompanyLeague = {
  slug: "trendyol",
  name: "Trendyol",
  logo: null,
  org: "Trendyol",
  month: "2026-12-01",
  daysLeft: 24,
  verified: 2,
  members: [{ login: "ada", player: {} as ListPlayer, points: 12, rank: 1 }]
}

const viewing = (login: string | undefined) =>
  vi.mocked(useViewer).mockReturnValue({
    data: login ? { login } : undefined,
    isPending: false
  } as unknown as ReturnType<typeof useViewer>)

describe("CompanyJoinBox", () => {
  beforeEach(() => {
    vi.mocked(useStartGithubLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      isSuccess: false
    } as unknown as ReturnType<typeof useStartGithubLogin>)
  })

  it("tells someone in the table their GitHub profile put them there", () => {
    viewing("ada")
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByText(/github profile says trendyol/i)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("points someone outside the table to the company field", () => {
    viewing("linus")
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByText(/put @Trendyol in the company field/i)).toBeInTheDocument()
  })

  it("asks a visitor to sign in, saying what it adds", () => {
    viewing(undefined)
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(screen.getByRole("button", { name: /github/i })).toBeInTheDocument()
    expect(screen.getByText(/verified check/i)).toBeInTheDocument()
  })

  it("invites a visitor to be the first verified member of a league without one", () => {
    viewing(undefined)
    renderWithProviders(<CompanyJoinBox league={{ ...league, verified: 0 }} />)

    expect(screen.getByText(/no verified member yet/i)).toBeInTheDocument()
  })
})
