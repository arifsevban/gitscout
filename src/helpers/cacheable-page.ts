/** Pages whose HTML is the same for everyone and may be a few minutes old. Anything not listed is never kept. */
const CACHEABLE =
  /^(?:\/tr)?(?:\/|\/leaderboard|\/top(?:\/[^/]+)?|\/vs(?:\/[^/]+\/[^/]+)?|\/special-cards|\/about|\/season)?\/?$/

export function isCacheablePage(pathname: string): boolean {
  return CACHEABLE.test(pathname)
}
