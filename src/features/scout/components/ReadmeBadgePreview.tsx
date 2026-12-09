import { BadgeCardPreview } from "@/features/scout/components/BadgeCardPreview"
import { GithubProfileMock } from "@/features/scout/components/GithubProfileMock"
import { BADGE_CARD_SIZES } from "@/features/scout/constants/badge.constants"
import { playerBadgeSize, playerBadgeSvg, svgDataUri } from "@/features/scout/helpers/player-badge"
import type { BadgeLocale, BadgeSize } from "@/features/scout/schemas/badge.schema"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** The cards' widths in the mock, scaled down from the README's 220 and 320 px to sit beside its text. */
const CARD_WIDTH = { medium: 150, full: 200 } as const

/** Room for the tallest badge, the full card, so switching sizes doesn't move the page. */
const BADGE_HEIGHT = Math.round(
  (BADGE_CARD_SIZES.full.height * CARD_WIDTH.full) / BADGE_CARD_SIZES.full.width
)

type ReadmeBadgePreviewProps = {
  player: ListPlayer
  size: BadgeSize
  locale?: BadgeLocale
}

/**
 * The README badge as it will sit on the person's GitHub profile: a drawn profile page with the badge at the
 * top of the README, drawn from the data at hand without waiting for the server's image.
 */
export function ReadmeBadgePreview({ player, size, locale = "en" }: ReadmeBadgePreviewProps) {
  const { login, ovr, rarity } = player

  return (
    <figure>
      <figcaption className="sr-only">{m.readme_teaser_mock()}</figcaption>
      <GithubProfileMock player={player}>
        <div className="flex max-w-full items-start" style={{ height: BADGE_HEIGHT }}>
          {size === "mini" ? (
            <img
              src={svgDataUri(playerBadgeSvg({ ovr, rarity, locale }))}
              alt={m.readme_badge_preview({ username: login })}
              {...playerBadgeSize({ ovr, rarity, locale })}
              className="h-5 w-fit max-w-full"
            />
          ) : (
            <BadgeCardPreview
              player={player}
              size={size}
              locale={locale}
              width={CARD_WIDTH[size]}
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
  )
}
