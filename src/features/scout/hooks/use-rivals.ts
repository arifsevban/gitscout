import { useQuery } from "@tanstack/react-query"

import { playerQueryOptions } from "@/features/scout/api/players.queries"

/** Same-position players closest in score to `login`; nothing is fetched until someone is picked. */
export function useRivals(login: string | undefined) {
  return useQuery({
    ...playerQueryOptions(login ?? ""),
    enabled: login !== undefined,
    select: (player) => player.similar
  })
}
