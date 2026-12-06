import { SAMPLE_PLAYERS } from "@/features/scout/constants/sample-players.constants"
import { STAT_ORDER, STAT_WEIGHTS } from "@/features/scout/constants/scoring.constants"
import { toExactDisplayScore } from "@/features/scout/helpers/compute-stats"
import { sampleFacts } from "@/features/scout/helpers/sample-facts"
import { scorePlayer } from "@/features/scout/helpers/score-player"
import type { Rarity, StatKey } from "@/features/scout/types/player.types"

/**
 * A fixed day for the example: the sample's calendar is built back from "now", and the About page is cached,
 * so a moving date would change the numbers daily and could differ between server and browser.
 */
export const WORKED_EXAMPLE_DATE = new Date("2026-12-01T12:00:00Z")

/** The sample player the README badge examples use, so the page shows one consistent example card. */
const EXAMPLE_LOGIN = "sample-gold"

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

/** The rating of the sample player worked out step by step, from the same functions that score real cards. */
export function workedExample(): WorkedExample | null {
  const sample = SAMPLE_PLAYERS.find((item) => item.login === EXAMPLE_LOGIN)
  if (!sample) return null
  const player = scorePlayer(sampleFacts(sample, WORKED_EXAMPLE_DATE), WORKED_EXAMPLE_DATE)
  const rows = STAT_ORDER.map((key) => {
    const raw = player.stats[key].raw
    const weight = STAT_WEIGHTS[key]
    return { key, shown: player.stats[key].value, raw, weight, contribution: raw * weight }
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
