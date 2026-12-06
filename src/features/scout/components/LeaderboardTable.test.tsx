import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { LeaderboardTable } from "@/features/scout/components/LeaderboardTable"
import { leaderboardSearchSchema } from "@/features/scout/schemas/leaderboard-search.schema"

vi.mock("@/features/scout/hooks/use-leaderboard-search", () => ({
  useLeaderboardSearch: () => ({ search: leaderboardSearchSchema.parse({}), update: vi.fn() })
}))
vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: undefined }) }))

describe("LeaderboardTable headers", () => {
  it("speak the full name of abbreviated columns once", () => {
    render(<LeaderboardTable players={[]} extraColumns={["stars", "trend"]} />)

    expect(screen.getByRole("button", { name: "OVR Overall" })).toBeInTheDocument()
    // The short and full names match, so it isn't read twice.
    expect(screen.getByRole("button", { name: "Stars" })).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "Lang Programming language" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("columnheader", { name: "Trend Trend (last 6 months)" })
    ).toBeInTheDocument()
  })

  it("shows the rank change unless it is hidden", () => {
    const { unmount } = render(<LeaderboardTable players={[]} />)
    expect(
      screen.getByRole("columnheader", { name: "Change Rank change (since last week)" })
    ).toBeInTheDocument()
    unmount()

    render(<LeaderboardTable players={[]} hiddenColumns={["change"]} />)
    expect(screen.queryByRole("columnheader", { name: /^Change/ })).not.toBeInTheDocument()
  })
})
