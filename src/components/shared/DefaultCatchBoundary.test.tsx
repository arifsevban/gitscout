import { screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DefaultCatchBoundary } from "@/components/shared/DefaultCatchBoundary"
import { renderWithProviders } from "@/test/render"

describe("DefaultCatchBoundary", () => {
  // The boundary logs the error it shows; keep the test output clean.
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("is the skip link target", async () => {
    renderWithProviders(<DefaultCatchBoundary error={new Error("boom")} reset={() => {}} />, {
      route: { path: "/{-$lang}/broken" },
      initialPath: "/broken"
    })
    const main = await screen.findByRole("main")
    expect(main).toHaveAttribute("id", "main-content")
    expect(main).toHaveAttribute("tabindex", "-1")
  })
})
