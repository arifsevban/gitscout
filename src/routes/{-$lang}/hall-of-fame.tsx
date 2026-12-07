import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { playersByLoginQueryOptions } from "@/features/scout/api/players.queries"
import { HallOfFamePage } from "@/features/scout/components/HallOfFamePage"
import { SpecialCardsSkeleton } from "@/features/scout/components/SpecialCardsSkeleton"
import { CREATOR_LOGIN_BATCHES } from "@/features/scout/constants/creator-cards.constants"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/hall-of-fame")({
  loader: ({ context }) =>
    Promise.all(
      CREATOR_LOGIN_BATCHES.map((logins) =>
        context.queryClient.ensureQueryData(playersByLoginQueryOptions(logins))
      )
    ).catch(() => undefined),
  head: () => ({
    meta: pageMeta(m.meta_hall_of_fame(), m.meta_hall_of_fame_description(), "hall-of-fame"),
    links: hreflangLinks("/hall-of-fame")
  }),
  pendingComponent: SpecialCardsSkeleton,
  component: HallOfFamePage
})
