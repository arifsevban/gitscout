import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { AccountMenuItems } from "@/components/shared/AccountMenuItems"
import { DropdownMenu, DropdownMenuContent } from "@/components/ui/dropdown-menu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useLogout: () => ({ isPending: false, mutate: vi.fn() })
}))

describe("AccountMenuItems", () => {
  it("puts the person's own recap right after their profile", async () => {
    renderWithProviders(
      <DropdownMenu open>
        <DropdownMenuContent>
          <AccountMenuItems login="octocat" />
        </DropdownMenuContent>
      </DropdownMenu>,
      { route: { path: "/{-$lang}" }, initialPath: "/" }
    )

    const items = await screen.findAllByRole("menuitem")
    expect(items.slice(0, 2).map((item) => item.getAttribute("href"))).toEqual([
      "/u/octocat",
      "/u/octocat/recap"
    ])
    expect(items[1]).toHaveTextContent("My 2026 recap")
  })
})
