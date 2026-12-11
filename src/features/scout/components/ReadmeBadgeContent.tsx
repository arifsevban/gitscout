import { useId, useState } from "react"

import { Bot, Code } from "lucide-react"
import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CopyStateIcon } from "@/features/scout/components/CopyStateIcon"
import { ReadmeBadgePreview } from "@/features/scout/components/ReadmeBadgePreview"
import { ReadmeBadgeStyleTabs } from "@/features/scout/components/ReadmeBadgeStyleTabs"
import {
  badgeEventStyle,
  readmeBadgeParts,
  readmeBadgePrompt,
  readmeBadgeSnippet
} from "@/features/scout/helpers/readme-badge"
import { badgeLocaleSchema } from "@/features/scout/schemas/badge.schema"
import type { BadgeLocale, BadgeStyle } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale, locales } from "@/paraglide/runtime.js"

/** How long the copied tick stays on the copy button. */
const COPIED_MS = 2000

type ReadmeBadgeContentProps = { player: ListPlayer }

/**
 * Everything for adding the README badge, without a heading: the profile page's section and the owner nudge's
 * dialog give it their own. Size and language on top, the badge on a drawn GitHub profile, the two copy buttons,
 * and the code itself folded away for those who paste it by hand.
 */
export function ReadmeBadgeContent({ player }: ReadmeBadgeContentProps) {
  const { login } = player
  const [style, setStyle] = useState<BadgeStyle>("medium")
  // Starts in the page's language, so the title on the badge reads as the visitor's card does; the tabs switch it.
  const [locale, setLocale] = useState<BadgeLocale>(getLocale())
  const [copied, setCopied] = useState(false)
  // The body shows both on the page and in a dialog, so its label needs an id of its own.
  const codeLabelId = useId()
  const parts = readmeBadgeParts(siteConfig.url, login, style, locale)
  const isCard = parts.width !== null
  const copyLabel = isCard ? m.readme_copy_html() : m.readme_copy_markdown()

  const copy = (via: "prompt" | "markdown") => {
    trackEvent({ name: "readme_badge_copied", login, via, ...badgeEventStyle(style), locale })
    const text =
      via === "prompt"
        ? readmeBadgePrompt(siteConfig.url, login, style, locale)
        : readmeBadgeSnippet(siteConfig.url, login, style, locale)
    navigator.clipboard
      .writeText(text)
      .then(() => {
        if (via === "markdown") {
          setCopied(true)
          setTimeout(() => setCopied(false), COPIED_MS)
        }
        toast.success(
          via === "prompt"
            ? m.readme_prompt_copied()
            : isCard
              ? m.readme_html_copied()
              : m.readme_markdown_copied()
        )
      })
      .catch((error: unknown) =>
        reportAndToast(error, m.readme_copy_failed(), "Could not copy the README badge")
      )
  }

  return (
    <div className="@container flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReadmeBadgeStyleTabs value={style} onChange={setStyle} />
        <Tabs
          value={locale}
          onValueChange={(value) => {
            const parsed = badgeLocaleSchema.safeParse(value)
            if (parsed.success) setLocale(parsed.data)
          }}
        >
          <TabsList aria-label={m.readme_lang_label()} className="h-8">
            {locales.map((item) => (
              <TabsTrigger key={item} value={item} lang={item} className="px-2.5 font-mono text-xs">
                {item.toLocaleUpperCase("en")}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <ReadmeBadgePreview player={player} style={style} locale={locale} />

      <div className="flex flex-col gap-2">
        <div className="grid gap-2 @sm:grid-cols-2">
          <Button onClick={() => copy("prompt")}>
            <Bot aria-hidden />
            {m.readme_copy_prompt()}
          </Button>
          <Button variant="secondary" onClick={() => copy("markdown")}>
            <Code aria-hidden />
            {copyLabel}
          </Button>
        </div>
        <p className="text-xs text-balance text-muted-foreground">{m.readme_how_prompt()}</p>
      </div>

      <Accordion>
        <AccordionItem value="code" className="border-t">
          <AccordionTrigger className="py-3 text-xs">{m.readme_show_code()}</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-2 pb-1">
            <span id={codeLabelId} className="text-xs font-medium text-muted-foreground">
              {isCard ? m.readme_html_label() : m.readme_markdown_label()}
            </span>
            <div
              role="group"
              aria-labelledby={codeLabelId}
              className="flex items-start gap-2 rounded-md border bg-background py-1.5 ps-3 pe-1.5"
            >
              <code className="min-w-0 flex-1 py-1 font-mono text-xs leading-relaxed break-all text-muted-foreground">
                {isCard ? (
                  <>
                    {'<a href="'}
                    <span className="text-code-link">{parts.link}</span>
                    {'"><img src="'}
                    <span className="text-code-image">{parts.image}</span>
                    {'" alt="'}
                    <span className="text-code-alt">{parts.alt}</span>
                    {`" width="${parts.width}"></a>`}
                  </>
                ) : (
                  <>
                    [![<span className="text-code-alt">{parts.alt}</span>](
                    <span className="text-code-image">{parts.image}</span>)](
                    <span className="text-code-link">{parts.link}</span>)
                  </>
                )}
              </code>
              <Button
                size="icon"
                variant="ghost"
                aria-label={copyLabel}
                onClick={() => copy("markdown")}
                className="size-8 shrink-0"
              >
                <CopyStateIcon copied={copied} checkClassName="text-success" />
              </Button>
            </div>
            <p className="text-xs text-balance text-muted-foreground">
              {isCard ? m.readme_how_html() : m.readme_how_markdown()}
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}
