import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import {
  answerCompanyRequest,
  getCompanyMembership,
  leaveCompanyLeague,
  requestCompanyLeague
} from "@/features/scout/api/company-league.functions"
import { CompanyJoinBox } from "@/features/scout/components/CompanyJoinBox"
import type { CompanyLeague, CompanyMembership } from "@/features/scout/types/league.types"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useStartGithubLogin: vi.fn()
}))

vi.mock("@/features/scout/api/company-league.functions", () => ({
  getCompanyMembership: vi.fn(),
  requestCompanyLeague: vi.fn(),
  leaveCompanyLeague: vi.fn(),
  answerCompanyRequest: vi.fn()
}))

const league: CompanyLeague = {
  slug: "trendyol",
  name: "Trendyol",
  logo: null,
  org: null,
  month: "2026-12-01",
  daysLeft: 24,
  verified: 2,
  members: []
}

const membership = (state: Partial<CompanyMembership>): CompanyMembership => ({
  state: "none",
  canApprove: false,
  requests: [],
  ...state
})

const signedIn = () =>
  vi.mocked(useViewer).mockReturnValue({
    data: { login: "ada" },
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

  it("lets someone the GitHub field put in leave", async () => {
    signedIn()
    vi.mocked(getCompanyMembership).mockResolvedValue(membership({ state: "github" }))
    vi.mocked(leaveCompanyLeague).mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(await screen.findByText(/github profile says trendyol/i)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /leave league/i }))
    expect(leaveCompanyLeague).toHaveBeenCalledWith({ data: { slug: "trendyol" } })
  })

  it("sends a request when a verified member can answer it", async () => {
    signedIn()
    vi.mocked(getCompanyMembership).mockResolvedValue(membership({ state: "none" }))
    vi.mocked(requestCompanyLeague).mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithProviders(<CompanyJoinBox league={league} />)

    await user.click(await screen.findByRole("button", { name: /request to join/i }))
    expect(requestCompanyLeague).toHaveBeenCalledWith({ data: { slug: "trendyol" } })
  })

  it("points to the GitHub field instead of a request nobody could answer", async () => {
    signedIn()
    vi.mocked(getCompanyMembership).mockResolvedValue(membership({ state: "none" }))
    renderWithProviders(<CompanyJoinBox league={{ ...league, verified: 0 }} />)

    expect(await screen.findByText(/no verified member yet/i)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /request to join/i })).not.toBeInTheDocument()
  })

  it("shows a member the requests waiting and lets them accept one", async () => {
    signedIn()
    vi.mocked(getCompanyMembership).mockResolvedValue(
      membership({
        state: "github",
        canApprove: true,
        requests: [{ login: "linus", avatarUrl: "https://avatars.githubusercontent.com/linus" }]
      })
    )
    vi.mocked(answerCompanyRequest).mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(await screen.findByText("@linus")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /^accept$/i }))
    expect(answerCompanyRequest).toHaveBeenCalledWith({
      data: { slug: "trendyol", login: "linus", accept: true }
    })
  })

  it("tells a viewer no one could answer a request before their membership loads", async () => {
    signedIn()
    vi.mocked(getCompanyMembership).mockReturnValue(new Promise(() => {}))
    renderWithProviders(<CompanyJoinBox league={{ ...league, verified: 0 }} />)

    expect(screen.getByText(/no verified member yet/i)).toBeInTheDocument()
  })

  it("asks a visitor to sign in without asking where they stand", async () => {
    vi.mocked(useViewer).mockReturnValue({
      data: undefined,
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
    renderWithProviders(<CompanyJoinBox league={league} />)

    expect(await screen.findByRole("button", { name: /github/i })).toBeInTheDocument()
    expect(screen.getByText(/verified check/i)).toBeInTheDocument()
    expect(getCompanyMembership).not.toHaveBeenCalled()
  })
})
