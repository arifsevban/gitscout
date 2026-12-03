import { queryOptions } from "@tanstack/react-query"

import { yearCardKeys } from "@/features/scout/api/query-keys"
import { getMyYearCards } from "@/features/scout/api/year-cards.functions"

/** Only for signed-in people and only in the browser, so nothing personal ends up in the HTML. */
export const myYearCardsQueryOptions = () =>
  queryOptions({
    queryKey: yearCardKeys.mine(),
    queryFn: ({ signal }) => getMyYearCards({ signal }),
    // Kept cards never change; a new one appears once a year.
    staleTime: 60 * 60_000
  })
