import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"

import { useViewer } from "@/hooks/use-viewer"

import {
  createLeague,
  deleteLeague,
  joinLeague,
  leaveLeague
} from "@/features/scout/api/league.functions"
import { leagueQueryOptions, myLeaguesQueryOptions } from "@/features/scout/api/league.queries"
import { leagueKeys } from "@/features/scout/api/query-keys"
import type { CreateLeagueInput } from "@/features/scout/schemas/league.schema"

export function useLeague(code: string) {
  return useSuspenseQuery(leagueQueryOptions(code))
}

export function useMyLeagues() {
  const { data: viewer } = useViewer()
  return useQuery({ ...myLeaguesQueryOptions(), enabled: Boolean(viewer) })
}

/** Every change touches both the league and the person's own list. */
function useLeagueMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: leagueKeys.all })
  })
}

export const useCreateLeague = () =>
  useLeagueMutation((data: CreateLeagueInput) => createLeague({ data }))

export const useJoinLeague = () =>
  useLeagueMutation((code: string) => joinLeague({ data: { code } }))

/** The list goes stale at once; the page being left is refreshed by whoever opens it next. */
export const useLeaveLeague = () =>
  useLeagueMutation((code: string) => leaveLeague({ data: { code } }))

/** Deleting leaves no page to refresh, so only the person's own list is asked again. */
export function useDeleteLeague() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => deleteLeague({ data: { code } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: leagueKeys.mine() })
  })
}
