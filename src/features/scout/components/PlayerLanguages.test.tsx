import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PlayerLanguages } from "@/features/scout/components/PlayerLanguages"

const player = { languages: ["Elixir", "Ruby"] }
const iconSrc = () => screen.getByRole("img").querySelector("img")?.getAttribute("src")

describe("PlayerLanguages", () => {
  it("shows the biggest language and names them all", () => {
    render(<PlayerLanguages player={player} />)
    const icon = screen.getByRole("img", { name: "Elixir, Ruby" })
    // Elixir has no icon file, so its initial stands in.
    expect(icon.textContent).toBe("E")
  })

  it("shows the filtered language when the player has it", () => {
    render(<PlayerLanguages player={player} filtered="Ruby" />)
    expect(iconSrc()).toBe("/icons/languages/ruby.svg")
  })

  it("falls back to the biggest language otherwise", () => {
    render(<PlayerLanguages player={{ languages: ["Go", "Ruby"] }} filtered="Rust" />)
    expect(iconSrc()).toBe("/icons/languages/go.svg")
  })

  it("shows the biggest language when none has a big enough share", () => {
    render(<PlayerLanguages player={{ languages: [], topLanguage: "Swift" }} />)
    expect(screen.getByRole("img", { name: "Swift" })).toBeDefined()
    expect(iconSrc()).toBe("/icons/languages/swift.svg")
  })

  it("shows a dash without languages", () => {
    render(<PlayerLanguages player={{}} />)
    expect(screen.getByText("–")).toBeDefined()
  })
})
