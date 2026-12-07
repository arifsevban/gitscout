import { Link } from "@tanstack/react-router"
import { ArrowRight, Bot, FileText } from "lucide-react"
import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { getLangParam } from "@/helpers/localized-url"

import { Button, buttonVariants } from "@/components/ui/button"
import { BadgeCardPreview } from "@/features/scout/components/BadgeCardPreview"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** The card badge the teaser offers: the medium card, as most READMEs use it. */
const TEASER_SIZE = "medium"

/** The card's width in the mock, close to how it sits beside a GitHub README's text. */
const MOCK_CARD_WIDTH = 150

/** The anchor of the full badge generator on the profile page. */
const PROFILE_BADGE_HASH = "readme-badge"

/** The role line under the name, in English like the rest of a GitHub profile: "Frontend Developer". */
function roleLine(position: ListPlayer["position"]) {
  return position === "Game Dev" ? "Game Developer" : `${position} Developer`
}

type ReadmeBadgeTeaserProps = {
  player: ListPlayer
}

/**
 * The settings page's short pitch for the README badge: a small drawn GitHub profile with the owner's own card
 * in its README, one button that copies the AI prompt, and a link to the profile for every size and language.
 * Drawn rather than a screenshot, so it follows the theme and shows the person's real card.
 */
export function ReadmeBadgeTeaser({ player }: ReadmeBadgeTeaserProps) {
  const { login } = player

  const copyPrompt = () => {
    trackEvent({
      name: "readme_badge_copied",
      login,
      via: "prompt",
      size: TEASER_SIZE,
      locale: "en"
    })
    const text = m.readme_prompt_card({
      url: `${siteConfig.url}/llms.txt`,
      username: login,
      size: TEASER_SIZE
    })
    navigator.clipboard
      .writeText(text)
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
        <p className="text-sm text-pretty text-muted-foreground">{m.readme_teaser_body()}</p>
      </div>

      {/* A GitHub profile in miniature: the avatar column, then the README box with the card inside. */}
      <figure className="flex gap-4 rounded-lg border bg-background p-3 @md:p-4">
        <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
        <div aria-hidden className="hidden w-28 shrink-0 flex-col gap-2 @md:flex">
          <img
            src={player.avatarUrl}
            alt=""
            width={112}
            height={112}
            loading="lazy"
            className="size-28 rounded-full border bg-muted object-cover"
          />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{player.name}</span>
            <span className="truncate font-mono text-xs text-muted-foreground">{login}</span>
            <span className="mt-1 truncate text-xs">{roleLine(player.position)}</span>
          </div>
          <span className="h-6 rounded-md border bg-muted/50" />
          <span className="h-2 w-4/5 rounded-full bg-muted" />
          <span className="h-2 w-3/5 rounded-full bg-muted" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border">
          <div
            aria-hidden
            className="flex items-center gap-1.5 border-b bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground"
          >
            <FileText className="size-3.5 shrink-0" />
            <span className="truncate">{login} / README.md</span>
          </div>
          <div className="flex flex-col gap-3 p-3">
            <BadgeCardPreview
              player={player}
              size={TEASER_SIZE}
              locale="en"
              width={MOCK_CARD_WIDTH}
            />
            <div aria-hidden className="flex flex-col gap-1.5">
              <span className="h-2 w-11/12 rounded-full bg-muted" />
              <span className="h-2 w-3/4 rounded-full bg-muted" />
              <span className="h-2 w-1/2 rounded-full bg-muted" />
            </div>
          </div>
        </div>
      </figure>

      <div className="flex flex-col gap-2 @sm:flex-row @sm:items-center">
        <Button size="sm" onClick={copyPrompt}>
          <Bot aria-hidden />
          {m.readme_copy_prompt()}
        </Button>
        <Link
          to="/{-$lang}/u/$username"
          params={{ lang: getLangParam(), username: login }}
          hash={PROFILE_BADGE_HASH}
          className={buttonVariants({ size: "sm", variant: "ghost", className: "@sm:ms-auto" })}
        >
          {m.readme_teaser_more()}
          <ArrowRight aria-hidden />
        </Link>
      </div>
      <p className="text-xs text-pretty text-muted-foreground">{m.readme_how_prompt()}</p>
    </section>
  )
}
