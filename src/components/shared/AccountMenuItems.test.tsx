import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { historyOpen } from "@/helpers/year-end"

import { AccountMenuItems } from "@/components/shared/AccountMenuItems"
import { DropdownMenu, DropdownMenuContent } from "@/components/ui/dropdown-menu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useLogout: () => ({ isPending: false, mutate: vi.fn() })
}))

vi.mock("@/helpers/year-end", () => ({ historyOpen: vi.fn() }))

async function menuLinks() {
  renderWithProviders(
    <DropdownMenu open>
      <DropdownMenuContent>
        <AccountMenuItems login="octocat" />
      </DropdownMenuContent>
    </DropdownMenu>,
    { route: { path: "/{-$lang}" }, initialPath: "/" }
  )
  const items = await screen.findAllByRole("menuitem")
  return items.map((item) => item.getAttribute("href")).filter(Boolean)
}

describe("AccountMenuItems", () => {
  it("lists the profile and settings, leaving out the history until the first card is kept", async () => {
    vi.mocked(historyOpen).mockReturnValue(false)
    expect(await menuLinks()).toEqual(["/u/octocat", "/settings"])
  })

  it("adds the history once the first card is kept", async () => {
    vi.mocked(historyOpen).mockReturnValue(true)
    expect(await menuLinks()).toEqual(["/u/octocat", "/history", "/settings"])
  })
})
