import { LoaderCircle, Mail } from "lucide-react"
import { toast } from "sonner"

import { trackEvent } from "@/lib/analytics"

import { EmailPrefsFields } from "@/features/scout/components/EmailPrefsFields"
import { useEmailPrefs } from "@/features/scout/hooks/use-email-prefs"
import { useUpdateEmailPrefs } from "@/features/scout/hooks/use-update-email-prefs"
import * as m from "@/paraglide/messages.js"

/** Settings section for the email choices; each tick saves at once. */
export function EmailPrefsSection() {
  const { prefs, loaded } = useEmailPrefs()
  const update = useUpdateEmailPrefs()
  // The ticks show the new choice at once while it saves, so the click never looks ignored.
  const shown = update.isPending ? { ...prefs, ...update.variables } : prefs

  return (
    <section
      id="email-prefs"
      aria-labelledby="email-prefs-heading"
      className="surface flex scroll-mt-20 flex-col gap-3 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="email-prefs-heading" className="flex items-center gap-2 text-base font-semibold">
          <Mail aria-hidden className="size-4" />
          {m.settings_email_title()}
          {update.isPending ? (
            <span
              role="status"
              className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground"
            >
              <LoaderCircle aria-hidden className="size-3 motion-safe:animate-spin" />
              {m.settings_saving()}
            </span>
          ) : null}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.settings_email_body()}</p>
      </div>
      <EmailPrefsFields
        value={shown}
        disabled={!loaded || update.isPending}
        onChange={(change) =>
          update.mutate(change, {
            onSuccess: () => {
              trackEvent({ name: "profile_updated", field: "email", from: "settings" })
              toast.success(m.settings_email_saved())
            },
            onError: () => toast.error(m.profile_save_failed())
          })
        }
      />
    </section>
  )
}
