import { createFileRoute, redirect } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { getSeasonEntry } from "@/features/scout/api/season-entry.functions"
import { SeasonSignIn } from "@/features/scout/components/SeasonSignIn"
import * as m from "@/paraglide/messages.js"

/**
 * The season link. It never shows a page of its own: a signed-in person goes straight to their report
 * (or to their profile, to make a card first), and anyone else is sent to the GitHub sign-in, which comes
 * back here and lands on their report. Old links to /season keep working this way.
 */
export const Route = createFileRoute("/{-$lang}/season")({
  beforeLoad: async ({ params }) => {
    const entry = await getSeasonEntry()
    if (!entry) return
    throw entry.hasCard
      ? redirect({
          to: "/{-$lang}/u/$username/season",
          params: { lang: params.lang, username: entry.login },
          search: {}
        })
      : redirect({
          to: "/{-$lang}/u/$username",
          params: { lang: params.lang, username: entry.login }
        })
  },
  head: () => ({
    meta: [
      ...pageMeta(m.season_entry_title(), m.season_entry_redirecting()),
      { name: "robots", content: "noindex" }
    ]
  }),
  component: SeasonSignIn
})
