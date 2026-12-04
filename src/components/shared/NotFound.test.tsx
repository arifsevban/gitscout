import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { NotFound } from "@/components/shared/NotFound"
import { renderWithProviders } from "@/test/render"

describe("NotFound", () => {
  it("is the skip link target", async () => {
    renderWithProviders(<NotFound />, {
      route: { path: "/{-$lang}/missing" },
      initialPath: "/missing"
    })
    const main = await screen.findByRole("main")
    expect(main).toHaveAttribute("id", "main-content")
    expect(main).toHaveAttribute("tabindex", "-1")
  })
})
