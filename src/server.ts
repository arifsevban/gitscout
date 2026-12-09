import handler from "@tanstack/react-start/server-entry"

import { withoutUnknownSearch } from "@/helpers/cacheable-page"

import { paraglideMiddleware } from "@/paraglide/server.js"

/** A cleaned address is the same for everyone, so the CDN answers repeats of a tracking link without us. */
const CLEAN_REDIRECT_CDN_SECONDS = 24 * 60 * 60

export default {
  fetch(req: Request): Promise<Response> {
    // One address per page: a trailing slash moves to the bare path for good, not with a temporary redirect.
    const url = new URL(req.url)
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.replace(/\/+$/, "")
      return Promise.resolve(Response.redirect(url, 301))
    }
    // Query keys the page doesn't read move to the bare address, so they can't each draw the page anew.
    const clean = req.method === "GET" || req.method === "HEAD" ? withoutUnknownSearch(url) : null
    if (clean) {
      return Promise.resolve(
        new Response(null, {
          status: 308,
          headers: {
            Location: `${clean.pathname}${clean.search}`,
            "Vercel-CDN-Cache-Control": `max-age=${CLEAN_REDIRECT_CDN_SECONDS}`
          }
        })
      )
    }
    // TanStack Router owns URL rewriting — pass the original request to avoid redirect loops.
    return paraglideMiddleware(req, () => handler.fetch(req))
  }
}
