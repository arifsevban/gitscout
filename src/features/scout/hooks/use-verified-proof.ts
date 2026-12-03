import { useSuspenseQuery } from "@tanstack/react-query"

import { verifiedProofQueryOptions } from "@/features/scout/api/players.queries"

export function useVerifiedProof() {
  return useSuspenseQuery(verifiedProofQueryOptions())
}
