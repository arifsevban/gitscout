const LEAGUE_PAGE = /^((?:\/(?:tr|en))?\/league\/)[^/]+(?=\/?$)/
const TOP_PAGE = /^((?:\/(?:tr|en))?\/top\/)[^/]+(?=\/?$)/

/**
 * The path a page view is counted under. A league's code is its invite and a top page's segment is free text,
 * so both become placeholders.
 */
export function analyticsPath(pathname: string): string {
  return pathname.replace(LEAGUE_PAGE, "$1[code]").replace(TOP_PAGE, "$1[page]")
}
