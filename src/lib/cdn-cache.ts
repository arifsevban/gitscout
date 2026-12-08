import { dangerouslyDeleteByTag, invalidateByTag } from "@vercel/functions"

/** Tag on every page and badge that shows one player's own card. */
export const playerCacheTag = (login: string) => `player-${login.toLowerCase()}`

/**
 * Tags per purge call. Vercel limits purges by calls, not tags, and keeps 128 tags per cached response; a
 * smaller batch keeps one failure from leaving many players out of date.
 */
const PURGE_BATCH = 64

/**
 * Takes players' pages out of Vercel's CDN. `"refresh"` marks them stale, so the next visitor still gets the old
 * page while a new one is drawn: right after a card refresh. `"delete"` removes them, so the next visit draws the
 * page first: right after the owner edits something visible, so they never see their old value. A failure is
 * reported, not thrown: the edit or the refresh itself has already been saved.
 */
export async function purgePlayerPages(
  logins: readonly string[],
  mode: "refresh" | "delete"
): Promise<void> {
  const tags = [...new Set(logins.map(playerCacheTag))]
  for (let index = 0; index < tags.length; index += PURGE_BATCH) {
    const batch = tags.slice(index, index + PURGE_BATCH)
    try {
      await (mode === "delete" ? dangerouslyDeleteByTag(batch) : invalidateByTag(batch))
    } catch (error) {
      console.error(new Error(`[cdn] purge failed: ${batch.join(",")}`, { cause: error }))
    }
  }
}
