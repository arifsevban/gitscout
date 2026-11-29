/** A league's link is its invite, so analytics sees the page but never the code. */
export function hideLeagueCode<T extends { url: string }>(event: T): T {
  return { ...event, url: event.url.replace(/(\/league\/)[^/?#]+/, "$1[code]") }
}
