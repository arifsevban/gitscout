import handler from "@tanstack/react-start/server-entry"

import { paraglideMiddleware } from "@/paraglide/server.js"

export default {
  fetch(req: Request): Promise<Response> {
    // One address per page: a trailing slash moves to the bare path for good, not with a temporary redirect.
    const url = new URL(req.url)
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.replace(/\/+$/, "")
      return Promise.resolve(Response.redirect(url, 301))
    }
    // TanStack Router owns URL rewriting — pass the original request to avoid redirect loops.
    return paraglideMiddleware(req, () => handler.fetch(req))
  }
}
