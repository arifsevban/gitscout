import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { CompanyLinks } from "@/features/scout/components/CompanyLinks"
import { renderWithProviders } from "@/test/render"

describe("CompanyLinks", () => {
  it("links a company without a league to its GitHub account", () => {
    renderWithProviders(
      <CompanyLinks companies={[{ name: "Acme", org: "acme", logo: null, slug: null }]} />
    )
    expect(screen.getByRole("link", { name: /Acme/ })).toHaveAttribute(
      "href",
      "https://github.com/acme"
    )
  })

  it("shows no plain text for a company with nothing to link to", () => {
    renderWithProviders(
      <CompanyLinks companies={[{ name: "Plain Name", org: null, logo: null, slug: null }]} />
    )
    expect(screen.queryByText("Plain Name")).not.toBeInTheDocument()
  })
})
