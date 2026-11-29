import { Link2 } from "lucide-react"
import { toast } from "sonner"

import { localizedUrl } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type LeagueInviteButtonProps = { code: string; name: string }

/** Shares the league's link: the system share sheet on phones, the clipboard elsewhere. */
export function LeagueInviteButton({ code, name }: LeagueInviteButtonProps) {
  const invite = () => {
    const url = localizedUrl(`/league/${code}`, getLocale())
    const text = m.league_invite_text({ name })
    if (typeof navigator.share === "function") {
      navigator.share({ text, url }).catch((error: unknown) => {
        // Closing the share sheet rejects too; only a real failure is worth a message.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          toast.error(m.league_invite_failed())
        }
      })
      return
    }
    navigator.clipboard
      .writeText(`${text} ${url}`)
      .then(() => toast.success(m.league_invite_copied()))
      .catch(() => toast.error(m.league_invite_failed()))
  }

  return (
    <Button size="sm" onClick={invite}>
      <Link2 aria-hidden />
      {m.league_invite()}
    </Button>
  )
}
