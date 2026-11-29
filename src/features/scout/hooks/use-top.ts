import { useSuspenseQuery } from "@tanstack/react-query"

import { topQueryOptions } from "@/features/scout/api/players.queries"

export function useTop(slug: string) {
  return useSuspenseQuery(topQueryOptions(slug))
}
