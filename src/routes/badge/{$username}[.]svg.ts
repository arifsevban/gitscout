import { createFileRoute } from "@tanstack/react-router"

import { playerBadgeResponse } from "@/features/scout/api/badge.api"
import { badgeLocaleSchema } from "@/features/scout/schemas/badge.schema"

/**
 * The badge added to profile READMEs; the address is permanent and does not depend on a language prefix. The language is chosen with `?lang=tr`;
 * a missing or unrecognised language falls back to English.
 */
export const Route = createFileRoute("/badge/{$username}.svg")({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const url = new URL(request.url)
        const locale = badgeLocaleSchema
          .optional()
          .catch(undefined)
          .parse(url.searchParams.get("lang") ?? undefined)
        return playerBadgeResponse(params.username, url, locale)
      }
    }
  }
})
