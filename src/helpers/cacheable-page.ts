/**
 * Pages whose HTML is the same for everyone and may be a few minutes old. Anything not listed is never kept.
 * One person's recap renders the same for every visitor: the story is drawn and the viewer loaded in the
 * browser. `/recap` (a redirect to each person's own report) and profiles stay out.
 */
const CACHEABLE =
  /^(?:\/tr)?(?:\/|\/leaderboard|\/top(?:\/[^/]+)?|\/vs(?:\/[^/]+\/[^/]+)?|\/special-cards|\/hall-of-fame|\/github-stars|\/about|\/privacy|\/rating|\/u\/[^/]+\/recap)?\/?$/

export function isCacheablePage(pathname: string): boolean {
  return CACHEABLE.test(pathname)
}
