import type { ReactNode } from "react"

import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { PublicViewer } from "@/lib/auth.functions"

import { ProfileSetup } from "@/features/scout/components/ProfileSetup"
import type { ListPlayer } from "@/features/scout/types/player.types"

const { updateDetails, updateCountry, updateBirthDate } = vi.hoisted(() => ({
  updateDetails: vi.fn(),
  updateCountry: vi.fn(),
  updateBirthDate: vi.fn()
}))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <a href="#link" onClick={onClick}>
      {children}
    </a>
  )
}))
vi.mock("@/features/scout/hooks/use-update-profile-details", () => ({
  useUpdateProfileDetails: () => ({ mutateAsync: updateDetails })
}))
vi.mock("@/features/scout/hooks/use-update-profile-country", () => ({
  useUpdateProfileCountry: () => ({ mutateAsync: updateCountry })
}))
vi.mock("@/features/scout/hooks/use-update-birth-date", () => ({
  useUpdateBirthDate: () => ({ mutateAsync: updateBirthDate })
}))
// The small card copy for phones isn't what these tests are about.
vi.mock("@/features/scout/components/PlayerCard", () => ({ PlayerCard: () => null }))

const viewer = {
  login: "octocat",
  country: "TR",
  favoriteTeam: null,
  city: null,
  gender: null,
  birthDate: null,
  birthDateChangesLeft: 2
} as unknown as PublicViewer

function renderSetup(preview = false) {
  const onPreviewFace = vi.fn()
  const onClose = vi.fn()
  render(
    <ProfileSetup
      player={{ login: "octocat" } as ListPlayer}
      viewer={viewer}
      preview={preview}
      onPreviewFace={onPreviewFace}
      onClose={onClose}
    />
  )
  return { onPreviewFace, onClose }
}

afterEach(() => vi.clearAllMocks())

describe("ProfileSetup", () => {
  it("previews the picked team and saves it together with the team card face", async () => {
    updateDetails.mockResolvedValue(undefined)
    const { onPreviewFace } = renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Beşiktaş/ }))
    expect(onPreviewFace).toHaveBeenCalledWith("besiktas")

    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(await screen.findByText("Where are you from?")).toBeInTheDocument()
    expect(updateDetails).toHaveBeenCalledWith({ favoriteTeam: "besiktas", cardFace: "team" })
  })

  it("drops an unsaved pick from the card when the team step is skipped", () => {
    const { onPreviewFace } = renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Trabzonspor/ }))
    fireEvent.click(screen.getByRole("button", { name: "Skip" }))

    expect(onPreviewFace).toHaveBeenLastCalledWith(null)
    expect(updateDetails).not.toHaveBeenCalled()
    expect(screen.getByText("Where are you from?")).toBeInTheDocument()
  })

  it("keeps the step open with a message when a save fails", async () => {
    updateDetails.mockRejectedValue(new Error("down"))
    renderSetup()

    fireEvent.click(screen.getByRole("radio", { name: /Beşiktaş/ }))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(screen.getByText(/Pick your team/)).toBeInTheDocument()
  })

  it("walks every step in the preview without saving anything", async () => {
    const { onClose } = renderSetup(true)

    fireEvent.click(screen.getByRole("radio", { name: /Beşiktaş/ }))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.change(await screen.findByLabelText("City"), { target: { value: "Bursa" } })
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }))
    fireEvent.click(await screen.findByRole("button", { name: "Done" }))

    expect(onClose).toHaveBeenCalled()
    expect(updateDetails).not.toHaveBeenCalled()
    expect(updateCountry).not.toHaveBeenCalled()
    expect(updateBirthDate).not.toHaveBeenCalled()
  })
})
