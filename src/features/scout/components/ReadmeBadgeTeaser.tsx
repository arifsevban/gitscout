import { useState } from "react"

import { Bot } from "lucide-react"
import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import { Button } from "@/components/ui/button"
import { ReadmeBadgeLocaleTabs } from "@/features/scout/components/ReadmeBadgeLocaleTabs"
import { ReadmeBadgePreview } from "@/features/scout/components/ReadmeBadgePreview"
import { ReadmeBadgeStyleTabs } from "@/features/scout/components/ReadmeBadgeStyleTabs"
import { badgeEventStyle, readmeBadgePrompt } from "@/features/scout/helpers/readme-badge"
import type { BadgeLocale, BadgeStyle } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ReadmeBadgeTeaserProps = {
  player: ListPlayer
}

/**
 * The settings page's short pitch for the README badge: the owner's own badge on a drawn GitHub profile, a size
 * and language picker that redraws it at once, and one button that copies the AI prompt for that size.
 */
export function ReadmeBadgeTeaser({ player }: ReadmeBadgeTeaserProps) {
  const { login } = player
  // Most READMEs use the medium card.
  const [style, setStyle] = useState<BadgeStyle>("medium")
  // Starts in the page's language, as the profile's badge section does; the tabs switch it.
  const [locale, setLocale] = useState<BadgeLocale>(getLocale())

  const copyPrompt = () => {
    trackEvent({
      name: "readme_badge_copied",
      login,
      via: "prompt",
      ...badgeEventStyle(style),
      locale
    })
    navigator.clipboard
      .writeText(readmeBadgePrompt(siteConfig.url, login, style, locale))
      .then(() => toast.success(m.readme_prompt_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.readme_copy_failed(), "Could not copy the README prompt")
      )
  }

  return (
    <section
      aria-labelledby="readme-teaser-heading"
      className="surface @container flex flex-col gap-4 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="readme-teaser-heading" className="text-base font-semibold text-balance">
          {m.readme_teaser_title()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{m.readme_teaser_body()}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReadmeBadgeStyleTabs value={style} onChange={setStyle} />
        <ReadmeBadgeLocaleTabs value={locale} onChange={setLocale} />
      </div>
      <ReadmeBadgePreview player={player} style={style} locale={locale} />

      <Button size="sm" onClick={copyPrompt} className="w-full @sm:w-fit">
        <Bot aria-hidden />
        {m.readme_copy_prompt()}
      </Button>
      <p className="text-xs text-balance text-muted-foreground">{m.readme_how_prompt()}</p>
    </section>
  )
}
