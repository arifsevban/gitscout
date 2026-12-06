import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { playersByLoginQueryOptions } from "@/features/scout/api/players.queries"
import { AboutPage } from "@/features/scout/components/AboutPage"
import { EXAMPLE_LOGINS } from "@/features/scout/constants/example-players.constants"
import { aboutFaqJsonLd } from "@/features/scout/helpers/about-faq"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/about")({
  // The house-ad strips' cards: five players from the cached list. `prefetchQuery` never throws, so a failed
  // read only leaves the strips out.
  loader: ({ context }) =>
    context.queryClient.prefetchQuery(playersByLoginQueryOptions(EXAMPLE_LOGINS)),
  head: () => ({
    meta: pageMeta(m.meta_about(), m.meta_about_description(), "about"),
    links: hreflangLinks("/about"),
    scripts: [{ type: "application/ld+json", children: aboutFaqJsonLd() }]
  }),
  component: AboutPage
})
