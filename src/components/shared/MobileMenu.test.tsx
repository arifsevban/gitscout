import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useViewer } from "@/hooks/use-viewer"

import { MobileMenu } from "@/components/shared/MobileMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useLogout: () => ({ mutate: vi.fn(), isPending: false })
}))

vi.mock("@/lib/repo-stars.functions", () => ({
  getRepoStars: vi.fn().mockResolvedValue(42)
}))

const mockUseViewer = vi.mocked(useViewer)

function renderMenu() {
  return renderWithProviders(<MobileMenu />, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("MobileMenu", () => {
  beforeEach(() => {
    mockUseViewer.mockReset()
    mockUseViewer.mockReturnValue({ data: null } as unknown as ReturnType<typeof useViewer>)
  })

  it("opens a sheet with the main pages, the card showcases and the tools", async () => {
    const user = userEvent.setup()

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Menu" }))

    const links: [string, string][] = [
      ["2026 recap", "/recap"],
      ["Leaderboard", "/leaderboard"],
      ["Duel", "/vs"],
      ["League", "/league"],
      ["Special cards", "/special-cards"],
      ["Hall of Fame", "/hall-of-fame"],
      ["GitHub Stars", "/github-stars"]
    ]
    for (const [name, href] of links) {
      expect(await screen.findByRole("link", { name })).toHaveAttribute("href", href)
    }
    expect(screen.getByRole("button", { name: "Türkçe" })).toBeInTheDocument()
  })

  it("closes the sheet once a link is chosen", async () => {
    const user = userEvent.setup()

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Menu" }))
    await user.click(await screen.findByRole("link", { name: "Leaderboard" }))

    await waitFor(() => expect(screen.queryByRole("link", { name: "Leaderboard" })).toBeNull())
  })
})
