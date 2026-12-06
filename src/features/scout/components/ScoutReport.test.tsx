import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ScoutReport } from "@/features/scout/components/ScoutReport"
import { computeArchetype } from "@/features/scout/helpers/archetype"
import { PART_SCORERS, withPartCount } from "@/features/scout/helpers/compute-stats"
import type { ScoredPartId } from "@/features/scout/helpers/compute-stats"
import type { PlayerDetail, Stat, StatKey } from "@/features/scout/types/player.types"
import { renderWithProviders } from "@/test/render"

function scored(summary: Stat["summary"], id: ScoredPartId, count: number): Stat {
  const base: Stat = { key: summary.key, value: 0, raw: 0, summary, parts: [PART_SCORERS[id](0)] }
  return withPartCount(base, id, count)
}

const stats: Record<StatKey, Stat> = {
  act: scored({ key: "act", contributions: 1776 }, "act_contributions", 1776),
  imp: scored({ key: "imp", stars: 210, forks: 40 }, "imp_stars", 210),
  com: scored({ key: "com", followers: 258 }, "com_followers", 258),
  rep: scored({ key: "rep", prs: 9, reviews: 0 }, "rep_prs", 9),
  con: scored({ key: "con", days: 127, streak: 14 }, "con_days", 127),
  exp: scored({ key: "exp", years: 8, contributions: 3880 }, "act_contributions", 3880)
}

// Only the fields the report reads; the rest of a profile doesn't change what it shows.
const player = {
  login: "ada",
  stats,
  archetype: computeArchetype(stats, "silver"),
  year: {
    commits: 400,
    prs: 12,
    reviews: 3,
    issues: 1,
    activeDays: 127,
    longestStreak: 14,
    weeklyTotals: Array.from({ length: 52 }, (_, index) => (index % 2 === 0 ? 30 : 0))
  },
  career: { followers: 258, stars: 210, contributions: 3880 },
  workStyle: {
    commits: 100,
    own: 90,
    repos: 6,
    top: null,
    topCommits: 0,
    private: 0,
    capped: false
  },
  topRepos: [{ fullName: "ada/engine", stars: 210, forks: 40, language: "C", isOrg: false }],
  positionBreakdown: { repoCount: 4, pythonAsData: false, roles: [], languages: [] },
  benchmarks: [
    { key: "commits", value: 400, aheadShare: 0.9 },
    { key: "activeDays", value: 127, aheadShare: 0.3 },
    { key: "longestStreak", value: 14, aheadShare: 0.5 },
    { key: "stars", value: 210, aheadShare: 0.8 },
    { key: "followers", value: 258, aheadShare: 0.7 }
  ],
  benchmarkPool: { position: "Backend", total: 501 },
  tierPeers: null
} as unknown as PlayerDetail

describe("ScoutReport", () => {
  it("answers how the player works in four cards with honest placings", () => {
    renderWithProviders(<ScoutReport player={player} ovr={73} strong={null} isOwner={false} />)

    for (const name of ["Activity", "Teamwork", "Consistency", "Impact"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument()
    }
    expect(screen.getByText("Compared with 500 other Backend developers")).toBeInTheDocument()
    expect(screen.getByText("Mostly own projects")).toBeInTheDocument()
    expect(screen.getByText("26")).toBeInTheDocument() // active weeks
    // 90% ahead reads as top 10%; a lower-half placing gets no chip.
    expect(screen.getByText("Top 10%")).toBeInTheDocument()
    expect(screen.queryByText("Top 70%")).not.toBeInTheDocument()
    // Within 3 points the progress bar under the card says it; the chip stays away.
    expect(screen.queryByText(/pts to/)).not.toBeInTheDocument()
  })

  it("names the points to the next tier when it is further away", () => {
    renderWithProviders(<ScoutReport player={player} ovr={70} strong={null} isOwner={false} />)

    expect(screen.getByText("5 pts to Gold")).toBeInTheDocument()
  })

  it("keeps the top-band chip near icon", () => {
    renderWithProviders(<ScoutReport player={player} ovr={88} strong={null} isOwner={false} />)

    expect(screen.getByText("Top tier")).toBeInTheDocument()
  })

  it("keeps the level and goals hidden while the rating is", () => {
    renderWithProviders(<ScoutReport player={player} ovr={null} strong={null} isOwner={false} />)

    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument()
    expect(screen.queryByText(/pts to/)).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Goals" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "To work on" })).not.toBeInTheDocument()
  })
})
