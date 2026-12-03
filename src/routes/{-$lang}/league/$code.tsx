import { createFileRoute } from "@tanstack/react-router"

import { ogImageMeta, pageMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import { leagueQueryOptions } from "@/features/scout/api/league.queries"
import { LeaguePage } from "@/features/scout/components/LeaguePage"
import { dayStamp, ogVersion } from "@/features/scout/helpers/og-version"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/$code")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(leagueQueryOptions(params.code)),
  head: ({ loaderData, params }) => ({
    meta: [
      ...(loaderData
        ? [
            ...pageMeta(m.league_page_title({ name: loaderData.name }), m.league_lead()),
            // The image address carries the day, so platforms get fresh points once a day.
            ...ogImageMeta(
              `${siteConfig.url}${params.lang ? `/${params.lang}` : ""}/og/league/${loaderData.code}?v=${ogVersion(dayStamp())}`
            )
          ]
        : pageMeta(m.league_title(), m.league_lead(), "league")),
      // The link is the invite, so it must not turn up in search results or referrers.
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "same-origin" }
    ]
  }),
  component: LeagueRoute
})

function LeagueRoute() {
  const { code } = Route.useParams()
  return <LeaguePage code={code} />
}
