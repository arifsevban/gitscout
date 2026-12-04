import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start"

import { isCacheablePage } from "@/helpers/cacheable-page"

/**
 * Baseline security headers (parity with the Next.js template's `headers()`).
 * Extend or replace when you add CSP / auth middleware.
 */
const securityHeadersMiddleware = createMiddleware().server(async ({ next }) => {
  const result = await next()

  result.response.headers.set("X-Frame-Options", "DENY")
  result.response.headers.set("X-Content-Type-Options", "nosniff")
  result.response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  result.response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

  return result
})

/**
 * Lets Vercel's CDN keep the public pages for a few minutes, so crawlers and repeat visits don't reach the
 * server. Safe because their HTML is the same for everyone: the URL alone picks the language and the viewer is
 * loaded in the browser. A person's recap is kept too: its story is drawn in the browser, and it is viewed in
 * bursts when it is shared. Profile pages are left out so an edit shows on the next visit. Browsers still
 * revalidate.
 */
const pageCacheMiddleware = createMiddleware().server(async ({ next, request }) => {
  const result = await next()
  const { response } = result
  const isPage = response.headers.get("Content-Type")?.startsWith("text/html")

  if (
    // Vercel keeps HEAD under its own key, so monitors and link checkers stop reaching the server too.
    (request.method === "GET" || request.method === "HEAD") &&
    response.status === 200 &&
    isPage &&
    !response.headers.has("Set-Cookie") &&
    isCacheablePage(new URL(request.url).pathname)
  ) {
    response.headers.set("CDN-Cache-Control", "max-age=300, stale-while-revalidate=3600")
  }

  return result
})

/** A custom `src/start.ts` turns off TanStack Start's automatic CSRF protection, so it is added here. */
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn"
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeadersMiddleware, pageCacheMiddleware, csrfMiddleware]
}))
