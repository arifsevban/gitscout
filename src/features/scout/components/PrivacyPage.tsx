import { useEffect } from "react"

import { Link, useLocation } from "@tanstack/react-router"
import { ExternalLink } from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { AiToolIcon } from "@/features/scout/components/AiToolIcon"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { PrivacyTable } from "@/features/scout/components/PrivacyTable"
import { RichInlineText } from "@/features/scout/components/RichText"
import {
  AI_TOOL_ICONS,
  AI_TOOL_NAMES,
  AI_TOOLS
} from "@/features/scout/constants/ai-tools.constants"
import * as m from "@/paraglide/messages.js"

/** The tools the AI assist card recognizes, shown as chips; Aider has no icon, so it's left out here. */
const PRIVACY_AI_TOOLS = AI_TOOLS.filter((tool) => AI_TOOL_ICONS[tool] !== null)

const bodyClass = "max-w-prose text-base/7 text-pretty text-foreground/80"

/** What Gitscout keeps about people, why, who sees it and for how long, plus how to get a card removed. */
export function PrivacyPage() {
  const hash = useLocation({ select: (location) => location.hash })

  // "Want your card removed?" links land on the removal note. The router resets the scroll after the
  // page change, so scrolling waits for the next tick.
  useEffect(() => {
    if (!hash) return
    const timer = setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ block: "start" })
    }, 100)
    return () => clearTimeout(timer)
  }, [hash])

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.about_privacy_title()} className="max-w-3xl">
        <p className="font-mono text-pretty text-muted-foreground">{m.about_privacy_intro()}</p>
      </PageHeader>

      <div className="flex max-w-3xl flex-col gap-4">
        <PrivacyTable />
        <p className={bodyClass}>
          <RichInlineText text={m.about_privacy_processors()} />
        </p>
      </div>

      {/* The profile's AI assist card links here. */}
      <section
        id="ai-assist"
        aria-labelledby="ai-assist-title"
        className="flex max-w-3xl scroll-mt-24 flex-col gap-1"
      >
        <h2 id="ai-assist-title" className="text-base font-semibold text-balance">
          {m.about_privacy_ai_title()}
        </h2>
        <ul className="my-2 flex flex-wrap gap-2">
          {PRIVACY_AI_TOOLS.map((tool) => (
            <li
              key={tool}
              lang="en"
              className="flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-xs font-medium"
            >
              <AiToolIcon tool={tool} />
              {AI_TOOL_NAMES[tool]}
            </li>
          ))}
        </ul>
        <p className={bodyClass}>
          <RichInlineText text={m.about_privacy_ai_body()} />
        </p>
        <p className={bodyClass}>
          <RichInlineText text={m.about_privacy_ai_hide()} />{" "}
          <Link
            to="/{-$lang}/settings"
            params={{ lang: getLangParam() }}
            hash="ai-tools-prefs"
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {m.about_privacy_ai_settings()}
          </Link>
        </p>
      </section>

      {/* "Want your card removed?" links land here; the heading uses the same red as those links. */}
      <section
        id="remove-card"
        aria-labelledby="remove-card-title"
        className="flex max-w-3xl scroll-mt-24 flex-col gap-1"
      >
        <h2
          id="remove-card-title"
          className="text-base font-semibold text-balance text-destructive"
        >
          {m.remove_card_link()}
        </h2>
        <p className={bodyClass}>
          <RichInlineText text={m.about_privacy_removal()} />{" "}
          <a
            href={`${siteConfig.links.github}/issues/new`}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent({ name: "outbound_clicked", target: "github_issue", placement: "privacy" })
            }
            className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {m.about_privacy_issue()}
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">{m.new_tab()}</span>
          </a>
        </p>
      </section>
    </main>
  )
}
