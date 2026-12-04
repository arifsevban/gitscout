import { useMutation, useQueryClient } from "@tanstack/react-query"

import { updateEmailPrefs } from "@/features/scout/api/email-prefs.functions"
import { emailPrefsQueryOptions } from "@/features/scout/api/email-prefs.queries"
import type { EmailPrefsInput } from "@/features/scout/schemas/email-prefs.schema"

/** Saves the owner's email choices, then rereads them. */
export function useUpdateEmailPrefs() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (prefs: EmailPrefsInput) => updateEmailPrefs({ data: prefs }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: emailPrefsQueryOptions().queryKey })
  })
}
