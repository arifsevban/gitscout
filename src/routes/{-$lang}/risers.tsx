import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { risersQueryOptions } from "@/features/scout/api/players.queries"
import { RisersPage } from "@/features/scout/components/RisersPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/risers")({
  loader: ({ context }) => context.queryClient.ensureQueryData(risersQueryOptions()),
  head: () => ({
    meta: pageMeta(m.meta_risers(), m.meta_risers_description(), "risers"),
    links: hreflangLinks("/risers")
  }),
  component: RisersPage
})
