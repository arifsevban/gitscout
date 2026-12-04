import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { DreamTeamField } from "@/features/scout/components/DreamTeamField"

vi.mock("@/features/scout/api/player-list.functions", () => ({
  searchPlayers: vi.fn().mockResolvedValue([])
}))
vi.mock("@/features/scout/api/players.functions", () => ({}))
vi.mock("@/features/scout/api/home-top.functions", () => ({}))
vi.mock("@/features/scout/hooks/use-players-by-login", () => ({
  usePlayersByLogin: () => ({ data: [] })
}))

function renderField(value: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <DreamTeamField value={value} onChange={vi.fn()} ownLogin="octocat" />
    </QueryClientProvider>
  )
}

describe("DreamTeamField", () => {
  it("names the search box with a label", () => {
    renderField([])
    expect(screen.getByRole("combobox", { name: "Search and add a developer" })).toBeInTheDocument()
  })

  it("hides the search box once the team is full", () => {
    renderField(["a", "b", "c", "d", "e"])
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
  })
})
