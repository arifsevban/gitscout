import { useMutation, useQueryClient } from "@tanstack/react-query"

import { viewerKeys } from "@/lib/auth.queries"

import { updateProfileDetails } from "@/features/scout/api/account.functions"
import { playerKeys } from "@/features/scout/api/query-keys"
import type { ProfileDetailsInput } from "@/features/scout/schemas/profile.schema"

/**
 * Saves city, gender, dream team, favorite team and the persistent card face. Along with settings, player
 * details are refreshed too: the profile page reads the persistent card face from there and it stays fresh in the cache for a day.
 */
export function useUpdateProfileDetails() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details: ProfileDetailsInput) => updateProfileDetails({ data: details }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: viewerKeys.all }),
        queryClient.invalidateQueries({ queryKey: playerKeys.details() })
      ])
  })
}
