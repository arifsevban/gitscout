/**
 * How long Vercel's CDN keeps a page and which tags can take it out early. Only pages whose HTML is the same for
 * everyone are listed: the URL alone picks the language and the viewer is loaded in the browser. `/recap` (a
 * redirect to each person's own report), the season page, leagues of friends and settings stay out.
 */
export type PageCachePolicy = { maxAgeSeconds: number; tags: string[] }

const DAY_SECONDS = 24 * 60 * 60

/**
 * A profile and its recap show one card, so they stay until that card changes: a refresh or an owner's edit
 * takes them out by tag. The cap only matters if a purge is ever missed: one monthly cycle.
 */
const PLAYER_PAGE_SECONDS = 31 * DAY_SECONDS
/** Lists show many cards and are never purged one by one: a week behind at most. */
const LIST_PAGE_SECONDS = 7 * DAY_SECONDS
/** Text pages change only with a deploy, which starts the CDN afresh anyway. */
const TEXT_PAGE_SECONDS = 30 * DAY_SECONDS

const PLAYER_PAGE = /^(?:\/tr)?\/u\/([^/]+)(?:\/recap)?\/?$/
const DUEL_PAGE = /^(?:\/tr)?\/vs\/([^/]+)\/([^/]+)\/?$/
const LIST_PAGE =
  /^(?:\/tr)?(?:\/|\/leaderboard|\/top(?:\/[^/]+)?|\/vs|\/special-cards|\/hall-of-fame|\/github-stars|\/league\/c\/[^/]+)?\/?$/
const TEXT_PAGE = /^(?:\/tr)?\/(?:about|privacy|rating)\/?$/

/** Must match `playerCacheTag` in `@/lib/cdn-cache`: helpers don't import from `lib`. */
const playerTag = (login: string) => `player-${login.toLowerCase()}`

/** The policy for `pathname`, or `null` for a page that is never kept. */
export function pageCachePolicy(pathname: string): PageCachePolicy | null {
  const player = PLAYER_PAGE.exec(pathname)
  if (player?.[1]) return { maxAgeSeconds: PLAYER_PAGE_SECONDS, tags: [playerTag(player[1])] }
  const duel = DUEL_PAGE.exec(pathname)
  if (duel?.[1] && duel[2]) {
    return { maxAgeSeconds: LIST_PAGE_SECONDS, tags: [playerTag(duel[1]), playerTag(duel[2])] }
  }
  if (LIST_PAGE.test(pathname)) return { maxAgeSeconds: LIST_PAGE_SECONDS, tags: [] }
  if (TEXT_PAGE.test(pathname)) return { maxAgeSeconds: TEXT_PAGE_SECONDS, tags: [] }
  return null
}
