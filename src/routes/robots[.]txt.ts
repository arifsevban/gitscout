import { createFileRoute } from "@tanstack/react-router"

import { siteConfig } from "@/config/site.config"

import { robotsTxt } from "@/helpers/robots-txt"

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async () => {
        // English is served without a prefix.
        const body = robotsTxt(siteConfig.url, ["", "/tr"])

        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
          }
        })
      }
    }
  }
})
