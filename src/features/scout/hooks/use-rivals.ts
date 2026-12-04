import { useQuery } from "@tanstack/react-query"

import { playerQueryOptions } from "@/features/scout/api/players.queries"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * Same-position players closest in score to `login`; a Turkish page suggests players in Türkiye first.
 * Nothing is fetched until someone is picked.
 */
export function useRivals(login: string | undefined) {
  const isTurkish = getLocale() === "tr"
  return useQuery({
    ...playerQueryOptions(login ?? ""),
    enabled: login !== undefined,
    select: (player) => (isTurkish ? player.similarTr : player.similar)
  })
}
