import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start"

import { MISSING_PAGE_SECONDS, pageCachePolicy } from "@/helpers/cacheable-page"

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

/** An expired page is still served for a day while the next one is drawn in the background. */
const STALE_WHILE_REVALIDATE_SECONDS = 24 * 60 * 60

/**
 * Lets Vercel's CDN keep the public pages, so crawlers and repeat visits don't reach the server. Safe because
 * their HTML is the same for everyone: the URL alone picks the language and the viewer is loaded in the
 * browser. Profiles stay until their card changes and are taken out by tag (`purgePlayerPages`); lists a
 * week. `Vercel-CDN-Cache-Control` is read by Vercel only, so browsers still revalidate.
 */
const pageCacheMiddleware = createMiddleware().server(async ({ next, request }) => {
  const result = await next()
  const { response } = result
  const isPage = response.headers.get("Content-Type")?.startsWith("text/html")
  // Vercel keeps HEAD under its own key, so monitors and link checkers stop reaching the server too.
  const isRead = request.method === "GET" || request.method === "HEAD"
  if (!isRead || !isPage || response.headers.has("Set-Cookie")) return result

  const policy = pageCachePolicy(new URL(request.url).pathname)
  if (!policy) return result
  if (response.status === 200) {
    response.headers.set(
      "Vercel-CDN-Cache-Control",
      `max-age=${policy.maxAgeSeconds}, stale-while-revalidate=${STALE_WHILE_REVALIDATE_SECONDS}`
    )
  } else if (response.status === 404 && policy.tags.length > 0) {
    // Only pages named after players: an unknown name is cheap to ask for and adding its card purges it.
    response.headers.set("Vercel-CDN-Cache-Control", `max-age=${MISSING_PAGE_SECONDS}`)
  } else {
    return result
  }
  if (policy.tags.length > 0) response.headers.set("Vercel-Cache-Tag", policy.tags.join(","))

  return result
})

/** A custom `src/start.ts` turns off TanStack Start's automatic CSRF protection, so it is added here. */
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn"
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityHeadersMiddleware, pageCacheMiddleware, csrfMiddleware]
}))
