import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { leagueQueryOptions } from "@/features/scout/api/league.queries"
import { LeaguePage } from "@/features/scout/components/LeaguePage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/$code")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(leagueQueryOptions(params.code)),
  head: ({ loaderData }) => ({
    meta: [
      ...pageMeta(
        loaderData ? m.league_page_title({ name: loaderData.name }) : m.league_title(),
        m.league_lead(),
        "league"
      ),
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
