import { localizedUrl } from "@/helpers/localized-url"

import type { Duel } from "@/features/scout/helpers/duel"
import type { ShareLocale, SharePlatform } from "@/features/scout/schemas/share.schema"
import * as m from "@/paraglide/messages.js"

type DuelPlayer = { login: string; name: string }

/**
 * Ready-made text for sharing a duel. The X version tags @gitscoutio and fits in 280 characters;
 * LinkedIn's composer can't turn a prefilled @ into a page mention, so that version ends with hashtags.
 * WhatsApp gets the short X text without the account tag.
 */
export function duelShareText(
  left: DuelPlayer,
  right: DuelPlayer,
  duel: Pick<Duel, "score" | "winner">,
  platform: SharePlatform | "whatsapp",
  locale: ShareLocale
) {
  const options = { locale }
  const url = localizedUrl(`/vs/${left.login}/${right.login}`, locale)
  const winner = duel.winner === "left" ? left : duel.winner === "right" ? right : null
  const score = m.duel_share_score(
    {
      left: left.name,
      right: right.name,
      leftScore: duel.score.left,
      rightScore: duel.score.right
    },
    options
  )
  const result = winner
    ? m.duel_share_winner({ winner: winner.name }, options)
    : m.duel_share_draw({}, options)

  if (platform === "x" || platform === "whatsapp") {
    const intro =
      platform === "x" ? m.duel_share_intro_x({}, options) : m.duel_share_intro({}, options)
    return [intro, `${score}\n${result}`, `${m.duel_share_outro_x({}, options)}\n${url}`].join(
      "\n\n"
    )
  }

  return [
    m.duel_share_intro({}, options),
    `${score}\n${result}`,
    `${m.duel_share_outro({}, options)}\n${url}`,
    m.share_tags({}, options)
  ].join("\n\n")
}
