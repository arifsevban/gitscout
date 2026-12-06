import { fireEvent, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ScoutNote } from "@/features/scout/components/ScoutNote"
import { computeArchetype } from "@/features/scout/helpers/archetype"
import { PART_SCORERS, withPartCount } from "@/features/scout/helpers/compute-stats"
import type { ScoredPartId } from "@/features/scout/helpers/compute-stats"
import { computeOvr } from "@/features/scout/helpers/score-player"
import type { Stat, StatKey } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

/** A stat scored from its count by the real part scorer, as the card stores it. */
function scored(summary: Stat["summary"], id: ScoredPartId, count: number): Stat {
  const base: Stat = { key: summary.key, value: 0, raw: 0, summary, parts: [PART_SCORERS[id](0)] }
  return withPartCount(base, id, count)
}

const respect = withPartCount(
  {
    key: "rep",
    value: 0,
    raw: 0,
    summary: { key: "rep", prs: 9, reviews: 0 },
    parts: [PART_SCORERS.rep_prs(0), PART_SCORERS.rep_reviews(0)]
  },
  "rep_prs",
  9
)

const stats: Record<StatKey, Stat> = {
  act: scored({ key: "act", contributions: 1776 }, "act_contributions", 1776),
  imp: scored({ key: "imp", stars: 210, forks: 40 }, "imp_stars", 210),
  com: scored({ key: "com", followers: 258 }, "com_followers", 258),
  rep: respect,
  con: scored({ key: "con", days: 127, streak: 14 }, "con_days", 127),
  exp: scored({ key: "exp", years: 8, contributions: 3880 }, "act_contributions", 3880)
}

describe("ScoutNote", () => {
  it("keeps three lines and opens short and medium-term goals from the card's formula", () => {
    const ovr = computeOvr(stats)
    renderWithProviders(
      <ScoutNote
        login="ada"
        archetype={computeArchetype(stats, "silver")}
        stats={stats}
        ovr={ovr}
        isOwner={false}
        peers={null}
        weeklyTotals={[]}
        aside={<p>Last year</p>}
      />
    )

    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    fireEvent.click(screen.getByRole("button", { name: /Show all/ }))
    expect(screen.getByRole("heading", { name: "Goals" })).toBeInTheDocument()
    expect(screen.getByText("Gold card: 73 → 75")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Short term" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Medium term" })).toBeInTheDocument()
    // The same stat gets a small step in the short term and a bigger one in the medium term.
    const steps = screen
      .getAllByText(/more active days in the last 365$/)
      .map((item) => item.parentElement?.textContent)
    expect(steps).toHaveLength(2)
    expect(steps[0]).not.toBe(steps[1])
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
  })
})
