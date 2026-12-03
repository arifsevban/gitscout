const HOUR_MS = 3_600_000

/** The first year with a kept year-end card; the history page starts here. */
export const FIRST_CARD_YEAR = 2026

/**
 * The year ends at midnight in Istanbul (UTC+3, no daylight saving), 31 December 21:00 UTC. The hourly job
 * may miss a run, so the capture stays open for a day after the cutoff; after that the year is skipped
 * rather than kept with a card from another day.
 */
const CAPTURE_WINDOW_MS = 24 * HOUR_MS

/** When `year` ends, in UTC. */
export function yearEndCutoff(year: number): Date {
  return new Date(Date.UTC(year, 11, 31, 21))
}

/** The year whose card should be kept now, or null outside the day after a year's cutoff. */
export function yearEndDue(now: Date): number | null {
  const time = now.getTime()
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() - 1]) {
    const cutoff = yearEndCutoff(year).getTime()
    if (year >= FIRST_CARD_YEAR && time >= cutoff && time < cutoff + CAPTURE_WINDOW_MS) return year
  }
  return null
}

/** The years the history page lists, newest first: from the first kept year to the current one. */
export function historyYears(now: Date): number[] {
  const last = Math.max(FIRST_CARD_YEAR, now.getUTCFullYear())
  return Array.from({ length: last - FIRST_CARD_YEAR + 1 }, (_, index) => last - index)
}
