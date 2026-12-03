import { createFileRoute, redirect } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { recapLandingQueryOptions } from "@/features/scout/api/players.queries"
import { getSeasonEntry } from "@/features/scout/api/season-entry.functions"
import { RecapLanding } from "@/features/scout/components/RecapLanding"
import { SEASON_YEAR } from "@/features/scout/helpers/season"
import * as m from "@/paraglide/messages.js"

/**
 * The recap link. A signed-in person goes straight to their recap (or to their profile, to make a card
 * first). Anyone else gets a page of its own: the card of the hour in its New Year face and two ways in, picking a card or signing in.
 */
export const Route = createFileRoute("/{-$lang}/recap")({
  beforeLoad: async ({ params }) => {
    const entry = await getSeasonEntry()
    if (!entry) return
    throw entry.hasCard
      ? redirect({
          to: "/{-$lang}/u/$username/recap",
          params: { lang: params.lang, username: entry.login },
          search: {}
        })
      : redirect({
          to: "/{-$lang}/u/$username",
          params: { lang: params.lang, username: entry.login }
        })
  },
  // The featured cards and counts come from the cached player list; no season is read here.
  loader: ({ context }) => context.queryClient.ensureQueryData(recapLandingQueryOptions()),
  head: () => ({
    meta: pageMeta(
      m.recap_landing_meta_title({ year: SEASON_YEAR }),
      m.recap_landing_meta_description({ year: SEASON_YEAR })
    ),
    links: hreflangLinks("/recap")
  }),
  component: RecapLanding
})
