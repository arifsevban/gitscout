import { useSuspenseQuery } from "@tanstack/react-query"

import { topHubQueryOptions } from "@/features/scout/api/players.queries"

export function useTopHub() {
  return useSuspenseQuery(topHubQueryOptions())
}
