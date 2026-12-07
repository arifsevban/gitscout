import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"
import { readSignedInHint } from "@/helpers/signed-in-hint"

import { leagueQueryOptions, myLeaguesQueryOptions } from "@/features/scout/api/league.queries"
import { LeaguesPage } from "@/features/scout/components/LeaguesPage"
import { readLastLeague } from "@/features/scout/helpers/last-league"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/")({
  // Runs on hover or touch of a link to this page, so the list and the last league's table are usually
  // in the cache by the click. Browser only, and only for someone who was signed in last time: the HTML
  // is shared through the CDN and must carry nothing personal, and nobody else has leagues to fetch.
  loader: ({ context }) => {
    if (typeof window === "undefined" || !readSignedInHint()) return
    void context.queryClient.prefetchQuery(myLeaguesQueryOptions())
    const lastCode = readLastLeague()
    if (lastCode) void context.queryClient.prefetchQuery(leagueQueryOptions(lastCode))
  },
  head: () => ({
    meta: [
      ...pageMeta(m.meta_league(), m.league_lead(), "league"),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/league")
  }),
  component: LeaguesPage
})
