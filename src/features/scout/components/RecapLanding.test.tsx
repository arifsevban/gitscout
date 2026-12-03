import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { RecapLandingData } from "@/features/scout/api/recap-landing.functions"
import { RecapLanding } from "@/features/scout/components/RecapLanding"
import type { ListPlayer } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

const card = (login: string, name: string) => ({ login, name, rarity: "gold" }) as ListPlayer

const OWN = card("octocat", "The Octocat")
const FEATURED = [card("hourcard", "Card Of The Hour"), card("octocat", "The Octocat")]

const LANDING: RecapLandingData = {
  featured: { world: FEATURED, tr: FEATURED },
  total: 1700,
  countries: { top: [], total: 0 }
}

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useSuspenseQuery: () => ({ data: LANDING })
}))
vi.mock("@/hooks/use-viewer", () => ({
  useStartGithubLogin: () => ({ mutate: vi.fn(), isPending: false, isError: false })
}))
vi.mock("@/features/scout/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/scout/components/SnowyCard", () => ({
  SnowyCard: ({ player }: { player: ListPlayer }) => <p data-testid="card">{player.name}</p>
}))
vi.mock("@/features/scout/components/PlayerCombobox", () => ({
  PlayerCombobox: ({ id }: { id: string }) => <input id={id} />
}))

function renderLanding(entry: Parameters<typeof RecapLanding>[0]["entry"]) {
  return renderWithProviders(<RecapLanding entry={entry} />, {
    route: { path: "/{-$lang}/recap" },
    initialPath: "/recap"
  })
}

describe("RecapLanding", () => {
  it("signed out: offers the GitHub sign-in and shows the card of the hour", async () => {
    renderLanding(null)
    expect(await screen.findByRole("button", { name: /Sign in with GitHub/ })).toBeInTheDocument()
    expect(screen.getByTestId("card")).toHaveTextContent("Card Of The Hour")
    expect(screen.getByText("No card yet?")).toBeInTheDocument()
    expect(screen.getByLabelText("Find your card")).toBeInTheDocument()
  })

  it("signed in with a card: their own card first and a button that plays their recap", async () => {
    renderLanding({ login: "octocat", card: OWN })
    const watch = await screen.findByRole("link", { name: "Watch my recap" })
    expect(watch).toHaveAttribute("href", "/u/octocat/recap")
    expect(screen.getByTestId("card")).toHaveTextContent("The Octocat")
    expect(screen.queryByRole("button", { name: /Sign in with GitHub/ })).toBeNull()
    expect(screen.getByLabelText("Find someone else's recap")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your 2026 recap is ready")
    // The featured card is still one "Another card" away, without the person's own card twice.
    expect(screen.getByRole("button", { name: /Another card/ })).toBeInTheDocument()
  })

  it("signed in without a card: one action that leads to making it", async () => {
    renderLanding({ login: "newdev", card: null })
    const create = await screen.findByRole("link", { name: "Create your card" })
    expect(create).toHaveAttribute("href", "/")
    expect(screen.queryByRole("button", { name: /Sign in with GitHub/ })).toBeNull()
    expect(screen.queryByText("No card yet?")).toBeNull()
    expect(screen.getByTestId("card")).toHaveTextContent("Card Of The Hour")
  })
})
