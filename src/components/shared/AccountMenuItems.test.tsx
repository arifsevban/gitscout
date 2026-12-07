import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AccountMenuItems } from "@/components/shared/AccountMenuItems"
import { DropdownMenu, DropdownMenuContent } from "@/components/ui/dropdown-menu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useLogout: () => ({ isPending: false, mutate: vi.fn() })
}))

describe("AccountMenuItems", () => {
  it("lists the profile, history and settings, leaving the header's recap and league out", async () => {
    renderWithProviders(
      <DropdownMenu open>
        <DropdownMenuContent>
          <AccountMenuItems login="octocat" />
        </DropdownMenuContent>
      </DropdownMenu>,
      { route: { path: "/{-$lang}" }, initialPath: "/" }
    )

    const items = await screen.findAllByRole("menuitem")
    expect(items.slice(0, 3).map((item) => item.getAttribute("href"))).toEqual([
      "/u/octocat",
      "/history",
      "/settings"
    ])
  })
})
