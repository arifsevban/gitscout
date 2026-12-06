import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"

import type { LeagueAction } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"

import { useHintedSignedIn } from "@/hooks/use-signed-in-hint"
import { useViewer } from "@/hooks/use-viewer"

import {
  answerCompanyRequest,
  leaveCompanyLeague,
  requestCompanyLeague
} from "@/features/scout/api/company-league.functions"
import {
  createLeague,
  deleteLeague,
  joinLeague,
  leaveLeague
} from "@/features/scout/api/league.functions"
import {
  companyMembershipQueryOptions,
  leagueQueryOptions,
  myLeaguesQueryOptions,
  playerCompanyLeagueQueryOptions
} from "@/features/scout/api/league.queries"
import { leagueKeys } from "@/features/scout/api/query-keys"
import type { CreateLeagueInput } from "@/features/scout/schemas/league.schema"

export function useLeague(code: string) {
  return useSuspenseQuery(leagueQueryOptions(code))
}

/**
 * The person's own leagues. When the last visit ended signed in, the request starts with the session
 * request instead of after it; the server reads the cookie and answers an empty list to anyone else.
 */
export function useMyLeagues() {
  const { data: viewer } = useViewer()
  const hinted = useHintedSignedIn()
  return useQuery({ ...myLeaguesQueryOptions(), enabled: Boolean(viewer) || hinted === true })
}

/**
 * Every change touches both the league and the person's own list. By default the mutation waits for the
 * refetch, so a join button stays disabled until the table shows the new member.
 */
function useLeagueMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  action: LeagueAction,
  { waitForRefetch = true }: { waitForRefetch?: boolean } = {}
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => trackEvent({ name: "league_action", action }),
    onSettled: () => {
      const refetch = queryClient.invalidateQueries({ queryKey: leagueKeys.all })
      return waitForRefetch ? refetch : undefined
    }
  })
}

/** Creating opens the new league's page, which loads it anyway; waiting would leave the form up. */
export const useCreateLeague = () =>
  useLeagueMutation((data: CreateLeagueInput) => createLeague({ data }), "created", {
    waitForRefetch: false
  })

export const useJoinLeague = () =>
  useLeagueMutation((code: string) => joinLeague({ data: { code } }), "joined")

/** The list goes stale at once; the page being left is refreshed by whoever opens it next. */
export const useLeaveLeague = () =>
  useLeagueMutation((code: string) => leaveLeague({ data: { code } }), "left")

/** Deleting leaves no page to refresh, so only the person's own list is asked again. */
export function useDeleteLeague() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => deleteLeague({ data: { code } }),
    onSuccess: () => trackEvent({ name: "league_action", action: "deleted" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: leagueKeys.mine() })
  })
}

/** Where the signed-in person stands in a company's league; asked only once someone is signed in. */
export function useCompanyMembership(slug: string) {
  const { data: viewer } = useViewer()
  return useQuery({ ...companyMembershipQueryOptions(slug), enabled: Boolean(viewer) })
}

export const useRequestCompanyLeague = () =>
  useLeagueMutation((slug: string) => requestCompanyLeague({ data: { slug } }), "company_requested")

export const useLeaveCompanyLeague = () =>
  useLeagueMutation((slug: string) => leaveCompanyLeague({ data: { slug } }), "company_left")

export const useAnswerCompanyRequest = () =>
  useLeagueMutation(
    (input: { slug: string; login: string; accept: boolean }) =>
      answerCompanyRequest({ data: input }),
    "company_answered"
  )

/** The company league a player's GitHub profile puts them in, with their place in it. */
export const usePlayerCompanyLeague = (login: string) =>
  useQuery(playerCompanyLeagueQueryOptions(login))
