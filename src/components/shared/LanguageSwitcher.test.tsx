import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"

describe("LanguageSwitcher", () => {
  it("starts its name with the visible label, so voice control can find it", () => {
    render(<LanguageSwitcher />)
    const button = screen.getByRole("button", { name: /^TR/ })
    expect(button).not.toHaveAttribute("aria-label")
  })
})
