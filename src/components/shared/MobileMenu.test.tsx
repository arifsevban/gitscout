import { screen } from "@testing-library/react"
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
  })

  it("lists the recap, all three card showcases, league, and sign-in when signed out", async () => {
    const user = userEvent.setup()
    mockUseViewer.mockReturnValue({ data: null } as unknown as ReturnType<typeof useViewer>)

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Open menu" }))

    expect(await screen.findByRole("menuitem", { name: "2026 recap" })).toHaveAttribute(
      "href",
      "/recap"
    )
    expect(screen.getByRole("menuitem", { name: "Special cards" })).toHaveAttribute(
      "href",
      "/special-cards"
    )
    expect(screen.getByRole("menuitem", { name: "Hall of Fame" })).toHaveAttribute(
      "href",
      "/hall-of-fame"
    )
    expect(screen.getByRole("menuitem", { name: "GitHub Stars" })).toHaveAttribute(
      "href",
      "/github-stars"
    )
    expect(screen.getByRole("menuitem", { name: "Friend league" })).toHaveAttribute(
      "href",
      "/league"
    )
    expect(screen.getByRole("menuitem", { name: "Sign in" })).toHaveAttribute("href", "/login")
  })

  it("shows the league once and account items instead of sign-in when signed in", async () => {
    const user = userEvent.setup()
    mockUseViewer.mockReturnValue({
      data: { login: "octocat", avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4" }
    } as unknown as ReturnType<typeof useViewer>)

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Account menu: @octocat" }))

    expect(await screen.findByText("@octocat")).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Hall of Fame" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "GitHub Stars" })).toBeInTheDocument()
    expect(screen.getAllByRole("menuitem", { name: "Friend league" })).toHaveLength(1)
    expect(screen.queryByRole("menuitem", { name: "Sign in" })).toBeNull()
  })
})
