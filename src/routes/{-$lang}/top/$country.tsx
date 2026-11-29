import { createFileRoute } from "@tanstack/react-router"

import { ogImageMeta, pageMeta } from "@/config/seo.config"
import { siteConfig } from "@/config/site.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { topQueryOptions } from "@/features/scout/api/players.queries"
import { LeaderboardSkeleton } from "@/features/scout/components/LeaderboardSkeleton"
import { TopPage } from "@/features/scout/components/TopPage"
import { ogVersion } from "@/features/scout/helpers/og-version"
import { topMeta } from "@/features/scout/helpers/top-text"

/** One top page: the segment is a country (`/top/turkiye`) or a programming language (`/top/typescript`). */
export const Route = createFileRoute("/{-$lang}/top/$country")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(topQueryOptions(params.country)),
  head: ({ loaderData, params }) => {
    if (!loaderData) return {}
    const { title, description } = topMeta(loaderData)
    // The image address carries the headcount, so a new developer means a fresh preview on every platform.
    const prefix = params.lang ? `/${params.lang}` : ""
    const image = ogImageMeta(
      `${siteConfig.url}${prefix}/og/top/${loaderData.slug}?v=${ogVersion(loaderData.total)}`
    )
    const meta = [...pageMeta(title, description), ...image]
    // A page still waiting for its developers stays out of search results until it opens.
    if (!loaderData.unlocked) return { meta: [...meta, { name: "robots", content: "noindex" }] }
    return { meta, links: hreflangLinks(`/top/${loaderData.slug}`) }
  },
  pendingComponent: LeaderboardSkeleton,
  component: TopPage
})
