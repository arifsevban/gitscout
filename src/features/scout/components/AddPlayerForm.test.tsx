import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"

const navigate = vi.fn()
const mutateAsync = vi.fn()
const trackEvent = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("@/lib/analytics", () => ({ trackEvent: (...args: unknown[]) => trackEvent(...args) }))
vi.mock("@/helpers/localized-url", () => ({ getLangParam: () => "tr" }))
// The card is "made" here: a real lookup would scout GitHub and write a new card to the database.
vi.mock("@/features/scout/hooks/use-add-player", () => ({
  useAddPlayer: ({ onStage }: { onStage?: (stage: unknown) => void }) => ({
    mutateAsync: async (username: string) => {
      onStage?.({ stage: "profile", profile: null })
      return mutateAsync(username)
    }
  })
}))

describe("AddPlayerForm on the recap landing page", () => {
  afterEach(() => {
    navigate.mockClear()
    mutateAsync.mockReset()
    trackEvent.mockClear()
  })

  it("opens the recap of the card it finds or makes, counted as a card request", async () => {
    const user = userEvent.setup()
    mutateAsync.mockResolvedValue({ login: "NewDev" })
    render(<AddPlayerForm variant="command" destination="recap" />)

    await user.type(screen.getByRole("textbox"), "newdev")
    await user.click(screen.getByRole("button"))

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: "/{-$lang}/u/$username/recap",
        params: { lang: "tr", username: "NewDev" },
        search: {}
      })
    )
    expect(mutateAsync).toHaveBeenCalledWith("newdev")
    expect(trackEvent).toHaveBeenCalledWith({ name: "card_requested", login: "NewDev" })
  })

  it("stays on the page with the error when the card can't be made", async () => {
    const user = userEvent.setup()
    mutateAsync.mockRejectedValue(new Error("github:not-found"))
    render(<AddPlayerForm variant="command" destination="recap" />)

    await user.type(screen.getByRole("textbox"), "nobody-here")
    await user.click(screen.getByRole("button"))

    expect(await screen.findByRole("alert")).not.toBeEmptyDOMElement()
    expect(navigate).not.toHaveBeenCalled()
    expect(trackEvent).toHaveBeenCalledWith({
      name: "card_request_failed",
      reason: "github:not-found"
    })
  })

  it("still opens the profile everywhere else", async () => {
    const user = userEvent.setup()
    mutateAsync.mockResolvedValue({ login: "octocat" })
    render(<AddPlayerForm />)

    await user.type(screen.getByRole("textbox"), "octocat")
    await user.click(screen.getByRole("button"))

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: "/{-$lang}/u/$username" })
      )
    )
  })
})
