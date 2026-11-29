import { UserPlus } from "lucide-react"
import { toast } from "sonner"

import { localizedUrl } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type InviteButtonProps = {
  /** The country or language the page is about. */
  name: string
  /** The page the invite links to; it shows how close the page is to opening. */
  slug: string
  variant?: "default" | "outline"
}

/** Shares an invite to a top page: the system share sheet on phones, the clipboard elsewhere. */
export function InviteButton({ name, slug, variant = "outline" }: InviteButtonProps) {
  const invite = () => {
    const url = localizedUrl(`/top/${slug}`, getLocale())
    const text = m.top_invite_text({ name })
    if (typeof navigator.share === "function") {
      navigator.share({ text, url }).catch((error: unknown) => {
        // Closing the share sheet rejects too; only a real failure is worth a message.
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          toast.error(m.top_invite_failed())
        }
      })
      return
    }
    navigator.clipboard
      .writeText(`${text} ${url}`)
      .then(() => toast.success(m.top_invite_copied()))
      .catch(() => toast.error(m.top_invite_failed()))
  }

  return (
    <Button variant={variant} size="sm" onClick={invite}>
      <UserPlus aria-hidden />
      {m.top_invite()}
    </Button>
  )
}
