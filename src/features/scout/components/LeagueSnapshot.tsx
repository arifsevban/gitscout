import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { Skeleton } from "@/components/ui/skeleton"
import { leagueQueryOptions } from "@/features/scout/api/league.queries"
import { LeagueRow } from "@/features/scout/components/LeagueRow"
import * as m from "@/paraglide/messages.js"

/** Rows shown beside the list; the full table is one click away. */
const SNAPSHOT_ROWS = 5

type LeagueSnapshotProps = {
  code: string
  viewerLogin: string
  className?: string
}

/**
 * The person's own league as it stands this month, in place of the made-up story: its top rows, the
 * days left and a link to the full table.
 */
export function LeagueSnapshot({ code, viewerLogin, className }: LeagueSnapshotProps) {
  const { data: league, isPending, isError } = useQuery(leagueQueryOptions(code))
  if (isPending) return <Skeleton className={cn("h-80 w-full max-w-sm rounded-xl", className)} />
  // The list beside it already links to every league; a failed table just leaves this side empty.
  if (isError) return null

  const max = league.members[0]?.points ?? 0
  const viewer = viewerLogin.toLowerCase()
  return (
    <section
      aria-labelledby="league-snapshot-heading"
      className={cn("surface w-full max-w-sm overflow-hidden", className)}
    >
      <div className="flex flex-col gap-0.5 border-b px-4 py-3">
        <h2 id="league-snapshot-heading" className="truncate font-semibold">
          {league.name}
        </h2>
        <p className="text-xs text-muted-foreground">
          {m.league_meta({ members: league.members.length, days: league.daysLeft })}
        </p>
      </div>
      <ol className="flex flex-col divide-y">
        {league.members.slice(0, SNAPSHOT_ROWS).map((member) => (
          <LeagueRow
            key={member.login}
            member={member}
            max={max}
            isViewer={member.login.toLowerCase() === viewer}
          />
        ))}
      </ol>
      <Link
        to="/{-$lang}/league/$code"
        params={{ lang: getLangParam(), code }}
        className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm font-medium transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {m.league_snapshot_open()}
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  )
}
