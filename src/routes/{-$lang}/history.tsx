import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { CardHistoryPage } from "@/features/scout/components/CardHistoryPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/history")({
  head: () => ({
    meta: [
      ...pageMeta(m.meta_history(), m.meta_history_description()),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/history")
  }),
  component: CardHistoryPage
})
