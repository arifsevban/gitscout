import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { playersByLoginQueryOptions } from "@/features/scout/api/players.queries"
import { GithubStarsPage } from "@/features/scout/components/GithubStarsPage"
import { SpecialCardsSkeleton } from "@/features/scout/components/SpecialCardsSkeleton"
import { GITHUB_STAR_LOGIN_BATCHES } from "@/features/scout/constants/github-star.constants"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/github-stars")({
  loader: ({ context }) =>
    Promise.all(
      GITHUB_STAR_LOGIN_BATCHES.map((logins) =>
        context.queryClient.ensureQueryData(playersByLoginQueryOptions(logins))
      )
    ).catch(() => undefined),
  head: () => ({
    meta: pageMeta(m.meta_github_stars(), m.meta_github_stars_description(), "github-stars"),
    links: hreflangLinks("/github-stars")
  }),
  pendingComponent: SpecialCardsSkeleton,
  component: GithubStarsPage
})
