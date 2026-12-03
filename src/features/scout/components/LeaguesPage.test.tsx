import { screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SIGNED_IN_HINT } from "@/constants/account.constants"
import { LAST_LEAGUE_STORAGE_KEY } from "@/constants/league.constants"

import { useViewer } from "@/hooks/use-viewer"

import { createLeague, getLeague, getMyLeagues } from "@/features/scout/api/league.functions"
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
    // The table beside the list stays loading; it has its own test.
    vi.mocked(getLeague).mockReturnValue(new Promise(() => {}))
  })

  it("with one league, leaves the list to the table beside it", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    renderPage()

    expect(await screen.findByRole("button", { name: /create a league/i })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /kod sevenler/i })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/league name/i)).not.toBeInTheDocument()
  })

  it("with several leagues, lists them with faces and names a new one in a row under them", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([league, { ...league, code: "b", name: "Ekip" }])
    const user = userEvent.setup()
    renderPage()

    const row = await screen.findByRole("link", { name: /kod sevenler/i })
    expect(row.querySelectorAll("img")).toHaveLength(5)
    expect(within(row).getByText("+3")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /create a league/i }))

    const items = within(screen.getByRole("list")).getAllByRole("listitem")
    expect(items).toHaveLength(3)
    expect(within(items[2] as HTMLElement).getByLabelText(/league name/i)).toHaveFocus()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(screen.queryByLabelText(/league name/i)).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /create a league/i })).toBeInTheDocument()
  })

  it("with one league, the new row opens a list of its own", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([league])
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole("button", { name: /create a league/i }))

    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(1)
    expect(screen.getByLabelText(/league name/i)).toHaveFocus()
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

  describe("while the session is still loading", () => {
    beforeEach(() => {
      vi.mocked(useViewer).mockReturnValue({
        data: undefined,
        isPending: true
      } as unknown as ReturnType<typeof useViewer>)
    })

    afterEach(() => {
      document.documentElement.removeAttribute(SIGNED_IN_HINT.attribute)
      localStorage.clear()
    })

    it("starts the story at once for someone whose last visit ended signed out", async () => {
      renderPage()

      expect(await screen.findByText(/company league/i)).toBeInTheDocument()
      expect(getMyLeagues).not.toHaveBeenCalled()
    })

    it("shows neither the story nor a league for someone who was signed in", async () => {
      document.documentElement.setAttribute(SIGNED_IN_HINT.attribute, "")
      vi.mocked(getMyLeagues).mockReturnValue(new Promise(() => {}))
      renderPage()

      await screen.findByRole("heading", { name: /friend league/i })
      expect(screen.queryByText(/company league/i)).not.toBeInTheDocument()
      // Asked for with the session, not after it.
      expect(getMyLeagues).toHaveBeenCalled()
    })

    it("asks for the league shown last time right away and remembers the one shown now", async () => {
      document.documentElement.setAttribute(SIGNED_IN_HINT.attribute, "")
      localStorage.setItem(LAST_LEAGUE_STORAGE_KEY, "b35kugq0vb")
      vi.mocked(getMyLeagues).mockResolvedValue([league])
      renderPage()

      await vi.waitFor(() =>
        expect(getLeague).toHaveBeenCalledWith(
          expect.objectContaining({ data: { code: "b35kugq0vb" } })
        )
      )
      await vi.waitFor(() =>
        expect(localStorage.getItem(LAST_LEAGUE_STORAGE_KEY)).toBe(league.code)
      )
      expect(screen.queryByText(/company league/i)).not.toBeInTheDocument()
    })
  })

  it("closes the new row once the league is created", async () => {
    vi.mocked(getMyLeagues).mockResolvedValue([league, { ...league, code: "b", name: "Ekip" }])
    vi.mocked(createLeague).mockResolvedValue({ code: "c46lvhr1wc" })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole("button", { name: /create a league/i }))
    await user.type(screen.getByLabelText(/league name/i), "Yeni Ekip{Enter}")

    await vi.waitFor(() => expect(screen.queryByLabelText(/league name/i)).not.toBeInTheDocument())
    expect(createLeague).toHaveBeenCalledWith({ data: { name: "Yeni Ekip" } })
  })
})
