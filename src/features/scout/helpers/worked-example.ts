import { SAMPLE_PLAYERS } from "@/features/scout/constants/sample-players.constants"
import { STAT_ORDER, STAT_WEIGHTS } from "@/features/scout/constants/scoring.constants"
import { toExactDisplayScore } from "@/features/scout/helpers/compute-stats"
import { sampleFacts } from "@/features/scout/helpers/sample-facts"
import { scorePlayer } from "@/features/scout/helpers/score-player"
import type { Rarity, ScoredPlayer, StatKey } from "@/features/scout/types/player.types"

/**
 * A fixed day for the sample: its calendar is built back from "now", and the About page is cached, so a
 * moving date would change the numbers daily and could differ between server and browser.
 */
export const WORKED_EXAMPLE_DATE = new Date("2026-12-01T12:00:00Z")

/**
 * The real card the example opens on, the project owner's: it follows every refresh of that card, so the page
 * always shows live numbers.
 */
export const DEFAULT_EXAMPLE_LOGIN = "omergulcicek"

/** The fallback when that card can't be read (sample data, an outage): the README badges' sample player. */
const SAMPLE_LOGIN = "sample-gold"

export type WorkedExample = {
  name: string
  /** `shown` is the stat as the card shows it, after the curve. */
  rows: { key: StatKey; shown: number; raw: number; weight: number; contribution: number }[]
  /** The weighted sum of raw stats, before the curve. */
  total: number
  /** The rating after the curve, with decimals, as ranking uses it. */
  exact: number
  ovr: number
  rarity: Rarity
}

/** A scored card's rating worked out step by step: raw stats, times their weights, summed, then curved. */
export function workedExampleFor(
  player: Pick<ScoredPlayer, "name" | "stats" | "ovr" | "rarity">
): WorkedExample {
  const rows = STAT_ORDER.map((key) => {
    const { raw, value } = player.stats[key]
    const weight = STAT_WEIGHTS[key]
    return { key, shown: value, raw, weight, contribution: raw * weight }
  })
  const total = rows.reduce((sum, row) => sum + row.contribution, 0)
  return {
    name: player.name,
    rows,
    total,
    exact: toExactDisplayScore(total),
    ovr: player.ovr,
    rarity: player.rarity
  }
}

/** The sample player's example, scored by the same functions as real cards on a fixed day. */
export function sampleWorkedExample(): WorkedExample | null {
  const sample = SAMPLE_PLAYERS.find((item) => item.login === SAMPLE_LOGIN)
  if (!sample) return null
  return workedExampleFor(
    scorePlayer(sampleFacts(sample, WORKED_EXAMPLE_DATE), WORKED_EXAMPLE_DATE)
  )
}
