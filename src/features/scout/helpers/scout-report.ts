import { RARITY_THRESHOLDS } from "@/features/scout/constants/scoring.constants"
import type { PeerRow, TierPeers } from "@/features/scout/helpers/tier-peers"
import type {
  Benchmark,
  BenchmarkKey,
  Rarity,
  TopRepo,
  WorkStyle
} from "@/features/scout/types/player.types"

/**
 * How the scout note talks to a card. A top card gets praise only; gold and silver get their gaps and goals;
 * bronze gets goals plus a few habits; a card under 50 gets a beginner's checklist and no comparisons.
 */
export type ScoutBand = "top" | "gold" | "silver" | "bronze" | "starter"

/** From here up a card is praised, not coached: nearly icon, and well inside the top of gold. */
const TOP_FROM = 85
/** Below this a profile barely uses GitHub yet; ranking it against others only discourages. */
const STARTER_BELOW = 50

export function scoutBand(ovr: number): ScoutBand {
  if (ovr >= TOP_FROM) return "top"
  if (ovr >= tierMin("gold")) return "gold"
  if (ovr >= tierMin("silver")) return "silver"
  return ovr >= STARTER_BELOW ? "bronze" : "starter"
}

function tierMin(rarity: Rarity): number {
  return RARITY_THRESHOLDS.find((threshold) => threshold.rarity === rarity)?.min ?? 0
}

/** The next tier and the points left to it, however far; null on an icon card. */
export function nextTier(ovr: number): { rarity: Rarity; left: number } | null {
  const next = RARITY_THRESHOLDS.filter((threshold) => threshold.min > ovr).sort(
    (a, b) => a.min - b.min
  )[0]
  return next ? { rarity: next.rarity, left: next.min - ovr } : null
}

/**
 * "Top 11%" against the benchmark pool, only where it says something good and true: a zero ties with many
 * others and would still read as 20–40%, and a lower half placing reads as a ranking, not a strength.
 */
export function topShare(benchmark: Benchmark | undefined): number | null {
  if (!benchmark || benchmark.aheadShare === null || benchmark.value <= 0) return null
  if (benchmark.aheadShare < 0.5) return null
  return Math.max(1, Math.round((1 - benchmark.aheadShare) * 100))
}

export function benchmarkOf(benchmarks: Benchmark[], key: BenchmarkKey): Benchmark | undefined {
  return benchmarks.find((item) => item.key === key)
}

/** Weeks with at least one contribution among the last 52 full ones; null on summaries without the weeks. */
export function activeWeeks(
  weeklyTotals: number[] | undefined
): { active: number; of: number } | null {
  if (!weeklyTotals || weeklyTotals.length === 0) return null
  return { active: weeklyTotals.filter((value) => value > 0).length, of: weeklyTotals.length }
}

/** Below this many public commits, the own/team split says little (same floor as the personal notes). */
const MIN_SPLIT_COMMITS = 20
/** Same cut-offs as the personal notes: 80% own reads as own projects, 30% or less as team projects. */
const OWN_SHARE = 0.8
const TEAM_SHARE = 0.3

export type TeamSplit = {
  /** Share of the year's public commits in the player's own repos, 0–100. */
  ownPct: number
  lean: "own" | "team" | "mixed"
}

export function teamSplit(style: WorkStyle | undefined): TeamSplit | null {
  if (!style || style.commits < MIN_SPLIT_COMMITS) return null
  const own = style.own / style.commits
  return {
    ownPct: Math.round(own * 100),
    lean: own >= OWN_SHARE ? "own" : own <= TEAM_SHARE ? "team" : "mixed"
  }
}

/** The most-starred repo the player owns; an organisation's repo isn't theirs to be praised for. */
export function bestOwnRepo(repos: TopRepo[]): TopRepo | null {
  return repos.find((repo) => !repo.isOrg && repo.stars > 0) ?? null
}

/** Where the player trails the near-rivals' average most, by share; for the note's "gaps". */
export function peerGaps(peers: TierPeers | null, limit = 2): PeerRow[] {
  if (!peers) return []
  return peers.rows
    .filter((row) => row.average > 0 && row.value < row.average)
    .sort((a, b) => a.value / a.average - b.value / b.average)
    .slice(0, limit)
}

export type StarterStep =
  | { kind: "repo"; none: boolean }
  | { kind: "commits" }
  | { kind: "regular"; days: number }
  | { kind: "community"; none: boolean }

/**
 * A beginner's checklist. Habits GitHub data can't show (branches, small commits, starring) are written as
 * suggestions; a line states a fact only when the card's data shows it, such as no public repo with code.
 */
export function starterSteps(input: {
  repoCount: number
  activeDays: number
  externalPrs: number
}): StarterStep[] {
  return [
    { kind: "repo", none: input.repoCount === 0 },
    { kind: "commits" },
    { kind: "regular", days: input.activeDays },
    { kind: "community", none: input.externalPrs === 0 }
  ]
}

/** At least this share of the year private reads as "mostly private", as in the personal notes. */
const MOSTLY_PRIVATE = 50

/**
 * The year's private contributions as a share of all, 0–100; null when none are reported. Same sum as the
 * personal notes, so the card and the note never disagree.
 */
export function privateShare(
  weeklyTotals: number[] | undefined,
  style: WorkStyle | undefined
): number | null {
  const total = (weeklyTotals ?? []).reduce((sum, value) => sum + value, 0)
  const count = style?.private ?? 0
  if (total <= 0 || count <= 0) return null
  return Math.min(100, Math.round((count / total) * 100))
}

export const isMostlyPrivate = (share: number | null) => share !== null && share >= MOSTLY_PRIVATE
