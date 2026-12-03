import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { LeaguesPage } from "@/features/scout/components/LeaguesPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/")({
  head: () => ({
    meta: [
      ...pageMeta(m.meta_league(), m.league_lead(), "league"),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/league")
  }),
  component: LeaguesPage
})
