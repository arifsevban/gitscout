import { useSuspenseQuery } from "@tanstack/react-query"

import { useViewer } from "@/hooks/use-viewer"

import { companyLeagueQueryOptions } from "@/features/scout/api/league.queries"
import { CompanyJoinBox } from "@/features/scout/components/CompanyJoinBox"
import { LeagueRow } from "@/features/scout/components/LeagueRow"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { sameLogin } from "@/features/scout/helpers/same-login"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * A company's league: everyone whose GitHub profile names it, ranked by this month's points. The table is the
 * same for everyone; where the viewer stands in it is asked for in the browser.
 */
export function CompanyLeaguePage({ slug }: { slug: string }) {
  const { data: league } = useSuspenseQuery(companyLeagueQueryOptions(slug))
  const { data: viewer } = useViewer()
  const max = Math.max(0, ...league.members.map((member) => member.points ?? 0))
  const month = new Intl.DateTimeFormat(getLocale(), {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${league.month}T00:00:00Z`))

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader eyebrow={`${m.company_league_eyebrow()} · ${month}`} title={league.name}>
        <p className="text-sm text-muted-foreground">
          {m.company_league_meta({
            members: league.members.length,
            verified: league.verified,
            days: league.daysLeft
          })}
        </p>
      </PageHeader>

      <CompanyJoinBox league={league} />

      <ol className="surface flex flex-col divide-y overflow-hidden">
        {league.members.map((member) => (
          <LeagueRow
            key={member.login}
            member={member}
            max={max}
            isViewer={sameLogin(member.login, viewer?.login)}
          />
        ))}
      </ol>

      <p className="text-xs text-balance text-muted-foreground">{m.company_league_rules()}</p>
    </main>
  )
}
