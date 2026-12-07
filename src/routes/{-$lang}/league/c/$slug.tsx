import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { companyLeagueQueryOptions } from "@/features/scout/api/league.queries"
import { CompanyLeaguePage } from "@/features/scout/components/CompanyLeaguePage"
import { LeagueBoardSkeleton } from "@/features/scout/components/LeagueBoardSkeleton"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/league/c/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(companyLeagueQueryOptions(params.slug)),
  head: ({ loaderData, params }) => ({
    meta: pageMeta(
      loaderData ? m.meta_company_league({ name: loaderData.name }) : m.league_board_title(),
      m.league_board_lead()
    ),
    links: hreflangLinks(`/league/c/${params.slug}`)
  }),
  pendingComponent: () => <LeagueBoardSkeleton ranked={false} />,
  component: CompanyLeagueRoute
})

function CompanyLeagueRoute() {
  const { slug } = Route.useParams()
  return <CompanyLeaguePage slug={slug} />
}
