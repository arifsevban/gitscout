import { useState } from "react"

import { Bot } from "lucide-react"
import { toast } from "sonner"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"

import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BadgeCardPreview } from "@/features/scout/components/BadgeCardPreview"
import { GithubProfileMock } from "@/features/scout/components/GithubProfileMock"
import { BADGE_CARD_SIZES, BADGE_SIZES } from "@/features/scout/constants/badge.constants"
import { playerBadgeSize, playerBadgeSvg, svgDataUri } from "@/features/scout/helpers/player-badge"
import { badgeSizeSchema } from "@/features/scout/schemas/badge.schema"
import type { BadgeSize } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

const SIZE_LABELS = {
  mini: m.readme_size_mini,
  medium: m.readme_size_medium,
  full: m.readme_size_full
} as const satisfies Record<BadgeSize, () => string>

/** The cards' widths in the mock, scaled down from the README's 220 and 320 px to sit beside its text. */
const MOCK_CARD_WIDTH = { medium: 150, full: 200 } as const

/** Room for the tallest badge, the full card, so switching sizes doesn't move the page. */
const MOCK_BADGE_HEIGHT = Math.round(
  (BADGE_CARD_SIZES.full.height * MOCK_CARD_WIDTH.full) / BADGE_CARD_SIZES.full.width
)

type ReadmeBadgeTeaserProps = {
  player: ListPlayer
}

/**
 * The settings page's short pitch for the README badge: a small drawn GitHub profile with the owner's own badge
 * in its README, a size picker that redraws it at once, and one button that copies the AI prompt for that size.
 * Drawn rather than a screenshot, so it follows the theme and shows the person's real card.
 */
export function ReadmeBadgeTeaser({ player }: ReadmeBadgeTeaserProps) {
  const { login } = player
  // Most READMEs use the medium card.
  const [size, setSize] = useState<BadgeSize>("medium")

  const copyPrompt = () => {
    trackEvent({ name: "readme_badge_copied", login, via: "prompt", size, locale: "en" })
    const url = `${siteConfig.url}/llms.txt`
    const text =
      size === "mini"
        ? m.readme_prompt({ url, username: login })
        : m.readme_prompt_card({ url, username: login, size })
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
        <p className="text-sm text-balance text-muted-foreground">{m.readme_teaser_body()}</p>
      </div>

      <Tabs
        value={size}
        onValueChange={(value) => {
          const parsed = badgeSizeSchema.safeParse(value)
          if (parsed.success) setSize(parsed.data)
        }}
      >
        <TabsList aria-label={m.readme_size_label()} className="h-8">
          {BADGE_SIZES.map((item) => (
            <TabsTrigger key={item} value={item} className="px-3 text-xs">
              {SIZE_LABELS[item]()}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <figure>
        <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
        <GithubProfileMock player={player}>
          <div className="flex items-start" style={{ height: MOCK_BADGE_HEIGHT }}>
            {size === "mini" ? (
              <img
                src={svgDataUri(
                  playerBadgeSvg({ ovr: player.ovr, rarity: player.rarity, locale: "en" })
                )}
                alt={m.readme_badge_preview({ username: login })}
                {...playerBadgeSize({ ovr: player.ovr, rarity: player.rarity, locale: "en" })}
                className="h-5 w-fit"
              />
            ) : (
              <BadgeCardPreview
                player={player}
                size={size}
                locale="en"
                width={MOCK_CARD_WIDTH[size]}
              />
            )}
          </div>
          <div aria-hidden className="flex flex-col gap-1.5">
            <span className="h-2 w-11/12 rounded-full bg-muted" />
            <span className="h-2 w-3/4 rounded-full bg-muted" />
            <span className="h-2 w-1/2 rounded-full bg-muted" />
          </div>
        </GithubProfileMock>
      </figure>

      <Button size="sm" onClick={copyPrompt} className="w-full @sm:w-fit">
        <Bot aria-hidden />
        {m.readme_copy_prompt()}
      </Button>
      <p className="text-xs text-pretty text-muted-foreground">{m.readme_how_prompt()}</p>
    </section>
  )
}
