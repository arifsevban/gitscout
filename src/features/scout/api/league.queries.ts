import { queryOptions } from "@tanstack/react-query"

import { getLeague, getMyLeagues } from "@/features/scout/api/league.functions"
import { leagueKeys } from "@/features/scout/api/query-keys"

const MINUTE_MS = 60_000

export const leagueQueryOptions = (code: string) =>
  queryOptions({
    queryKey: leagueKeys.detail(code),
    queryFn: ({ signal }) => getLeague({ data: { code }, signal }),
    staleTime: 5 * MINUTE_MS
  })

/** Only for signed-in people and only in the browser, so nothing personal ends up in the HTML. */
export const myLeaguesQueryOptions = () =>
  queryOptions({
    queryKey: leagueKeys.mine(),
    queryFn: ({ signal }) => getMyLeagues({ signal }),
    staleTime: MINUTE_MS
  })
