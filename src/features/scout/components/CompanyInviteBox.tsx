import { UserPlus } from "lucide-react"
import { toast } from "sonner"

import { COMPANY_LEAGUE_MIN, LEAGUE_ACTIVE_MIN } from "@/constants/league.constants"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { localizedUrl } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import { canShareNatively } from "@/features/scout/helpers/can-share-natively"
import type { CompanyLeague } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * For a company too small for the league board: how many people it still needs, and an invite for teammates,
 * through the system share sheet on phones and the clipboard elsewhere.
 */
export function CompanyInviteBox({ league }: { league: CompanyLeague }) {
  const org = league.org ?? league.name
  const invite = () => {
    const url = localizedUrl(`/league/c/${league.slug}`, getLocale())
    const text = m.company_invite_text({ name: league.name, org })
    if (canShareNatively()) {
      navigator
        .share({ text, url })
        .then(() => trackEvent({ name: "invite_shared", kind: "company", via: "native" }))
        .catch((error: unknown) => {
          // Closing the share sheet rejects too; only a real failure is worth a message.
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            reportAndToast(error, m.company_invite_failed(), "Could not share the company invite")
          }
        })
      return
    }
    navigator.clipboard
      .writeText(`${text} ${url}`)
      .then(() => {
        toast.success(m.company_invite_copied())
        trackEvent({ name: "invite_shared", kind: "company", via: "copy_message" })
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.company_invite_failed(), "Could not copy the company invite")
      )
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="max-w-2xl text-sm text-balance text-muted-foreground">
        {m.company_invite_lead({
          min: COMPANY_LEAGUE_MIN,
          active: LEAGUE_ACTIVE_MIN,
          name: league.name,
          count: league.members.length,
          org
        })}
      </p>
      <Button variant="outline" size="sm" onClick={invite}>
        <UserPlus aria-hidden />
        {m.company_invite()}
      </Button>
    </div>
  )
}
