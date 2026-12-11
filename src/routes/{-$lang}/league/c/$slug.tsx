import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { companyLeagueQueryOptions } from "@/features/scout/api/league.queries"
import { CompanyLeagueNotFound } from "@/features/scout/components/CompanyLeagueNotFound"
import { CompanyLeaguePage } from "@/features/scout/components/CompanyLeaguePage"
import { LeagueBoardSkeleton } from "@/features/scout/components/LeagueBoardSkeleton"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/c/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(companyLeagueQueryOptions(params.slug)),
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? [
          ...pageMeta(
            m.meta_company_league({ name: loaderData.name }),
            m.meta_company_league_description({ name: loaderData.name }),
            "company-league"
          ),
          // A company with only a few people is reached from their profiles; search engines get the listed ones.
          ...(loaderData.listed ? [] : [{ name: "robots", content: "noindex" }])
        ]
      : pageMeta(m.meta_leagues(), m.league_board_lead(), "league"),
    links: hreflangLinks(`/league/c/${params.slug}`)
  }),
  pendingComponent: () => <LeagueBoardSkeleton ranked={false} />,
  notFoundComponent: CompanyLeagueNotFound,
  component: CompanyLeagueRoute
})

function CompanyLeagueRoute() {
  const { slug } = Route.useParams()
  return <CompanyLeaguePage slug={slug} />
}
