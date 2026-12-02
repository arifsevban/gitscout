import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { SeasonVideoButton } from "@/features/scout/components/SeasonVideoButton"
import type { SeasonVideo } from "@/features/scout/hooks/use-season-video"

const video = (overrides: Partial<SeasonVideo>): SeasonVideo => ({
  supported: true,
  state: { status: "idle" },
  fileName: "gitscout-octocat-2026.mp4",
  capturing: false,
  stillsRef: { current: null },
  start: vi.fn(() => Promise.resolve()),
  cancel: vi.fn(),
  ...overrides
})

describe("SeasonVideoButton", () => {
  it("shows nothing where the browser can't record MP4", () => {
    const { container } = render(
      <SeasonVideoButton video={video({ supported: false })} variant="page" />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("holds its place without a button until the browser has been asked", () => {
    render(<SeasonVideoButton video={video({ supported: undefined })} variant="page" />)
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("goes back to the main button after a cancel", async () => {
    const user = userEvent.setup()
    const recording = video({ state: { status: "recording", progress: 0.1 } })
    const { rerender } = render(<SeasonVideoButton video={recording} variant="page" />)
    await user.click(screen.getByRole("button", { name: /cancel the video/i }))
    rerender(
      <SeasonVideoButton video={{ ...recording, state: { status: "idle" } }} variant="page" />
    )
    expect(screen.getByRole("button", { name: /download video/i })).toHaveFocus()
  })

  it("shows the progress and lets the viewer cancel", async () => {
    const user = userEvent.setup()
    const recording = video({ state: { status: "recording", progress: 0.42 } })
    render(<SeasonVideoButton video={recording} variant="page" />)

    expect(screen.getByRole("button", { name: /recording the video… 42%/i })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: /cancel the video/i }))
    expect(recording.cancel).toHaveBeenCalledOnce()
  })

  it("offers the finished file again under its name", () => {
    const file = new File(["x"], "gitscout-octocat-2026.mp4", { type: "video/mp4" })
    render(
      <SeasonVideoButton
        video={video({ state: { status: "ready", url: "blob:video", file } })}
        variant="page"
      />
    )
    const link = screen.getByRole("link", { name: /save the video/i })
    expect(link).toHaveAttribute("download", "gitscout-octocat-2026.mp4")
    expect(link).toHaveAttribute("href", "blob:video")
    expect(screen.getByText(/video ready/i)).toBeInTheDocument()
  })
})
