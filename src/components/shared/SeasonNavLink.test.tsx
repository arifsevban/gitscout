import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import { renderWithProviders } from "@/test/render"

const { viewer } = vi.hoisted(() => ({ viewer: { current: null as { login: string } | null } }))

vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: viewer.current }) }))

function renderLink() {
  return renderWithProviders(<SeasonNavLink>Recap</SeasonNavLink>, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("SeasonNavLink", () => {
  it("signed out: opens the recap's home page", async () => {
    viewer.current = null
    renderLink()
    expect(await screen.findByRole("link", { name: "Recap" })).toHaveAttribute("href", "/recap")
  })

  it("signed in: opens the person's own recap", async () => {
    viewer.current = { login: "octocat" }
    renderLink()
    expect(await screen.findByRole("link", { name: "Recap" })).toHaveAttribute(
      "href",
      "/u/octocat/recap"
    )
  })
})
