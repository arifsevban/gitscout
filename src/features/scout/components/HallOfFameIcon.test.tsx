import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
import { HallOfFameIcon } from "@/features/scout/components/HallOfFameIcon"
import { creatorHonorWish } from "@/features/scout/helpers/creator-card"
import { renderWithProviders } from "@/test/render"

describe("HallOfFameIcon", () => {
  it("renders a labelled image mark with the creator's honor label", () => {
    renderWithProviders(
      <TooltipProvider>
        <HallOfFameIcon creator="torvalds" />
      </TooltipProvider>
    )

    const mark = screen.getByRole("img", { name: creatorHonorWish("torvalds") })
    expect(mark).toBeInTheDocument()
    expect(mark.querySelector("svg")).not.toBeNull()
  })
})
