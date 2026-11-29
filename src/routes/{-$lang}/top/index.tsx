import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { topHubQueryOptions } from "@/features/scout/api/players.queries"
import { LeaderboardSkeleton } from "@/features/scout/components/LeaderboardSkeleton"
import { TopHubPage } from "@/features/scout/components/TopHubPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/top/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(topHubQueryOptions()),
  head: () => ({
    meta: pageMeta(m.meta_top(), m.meta_top_description(), "leaderboard"),
    links: hreflangLinks("/top")
  }),
  pendingComponent: LeaderboardSkeleton,
  component: TopHubPage
})
