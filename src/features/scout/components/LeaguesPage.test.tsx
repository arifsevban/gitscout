import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useViewer } from "@/hooks/use-viewer"

import { getMyLeagues } from "@/features/scout/api/league.functions"
import { LeaguesPage } from "@/features/scout/components/LeaguesPage"
import type { MyLeague } from "@/features/scout/types/league.types"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useStartGithubLogin: vi.fn()
}))

vi.mock("@/features/scout/api/league.functions", () => ({
  createLeague: vi.fn(),
  deleteLeague: vi.fn(),
  getLeague: vi.fn(),
  getMyLeagues: vi.fn(),
  joinLeague: vi.fn(),
  leaveLeague: vi.fn()
}))

const face = (login: string) => ({
  login,
  avatarUrl: `https://avatars.githubusercontent.com/${login}`
})

const league: MyLeague = {
  code: "a24jtpf9ua",
  name: "Kod Sevenler",
  members: 8,
  faces: ["ada", "linus", "grace", "ken", "dennis"].map(face)
}

function renderPage() {
  return renderWithProviders(<LeaguesPage />, { route: { path: "/{-$lang}/league" } })
}

describe("LeaguesPage", () => {
  beforeEach(() => {
    vi.mocked(useViewer).mockReturnValue({
      data: { login: "ada" },
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
  })

  it("ligi olana önce liglerini avatarlarla, kurma formunu ise tek butonla gösterir", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    renderPage()

    const row = await screen.findByRole("link", { name: /kod sevenler/i })
    expect(row.querySelectorAll("img")).toHaveLength(5)
    expect(within(row).getByText("+3")).toBeInTheDocument()
    expect(screen.queryByLabelText(/league name/i)).not.toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole("button", { name: /create a league/i }))

    expect(within(screen.getByRole("dialog")).getByLabelText(/league name/i)).toBeInTheDocument()
  })

  it("ligi olmayana kurma formunu açık gösterir", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([])
    renderPage()

    expect(await screen.findByLabelText(/league name/i)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /create a league/i })).not.toBeInTheDocument()
  })

  it("lig sınırına gelene butonu göstermez", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue(
      ["a", "b", "c"].map((code) => ({ ...league, code, name: `Lig ${code}` }))
    )
    renderPage()

    expect(await screen.findAllByRole("link", { name: /lig/i })).toHaveLength(3)
    expect(screen.queryByRole("button", { name: /create a league/i })).not.toBeInTheDocument()
  })
})
