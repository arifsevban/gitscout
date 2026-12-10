import { localizedUrl } from "@/helpers/localized-url"

import {
  archetypeNote,
  badgeName,
  rarityLabel,
  strongStatText,
  titleText
} from "@/features/scout/helpers/player-text"
import { strongStat } from "@/features/scout/helpers/strong-stat"
import type { ShareLocale, SharePlatform } from "@/features/scout/schemas/share.schema"
import type { PlayerDetail } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/** Maximum number of badges counted in the LinkedIn text; more would lengthen the list. */
const SHARED_BADGES = 3

/**
 * Ready-made text for sharing the card on social media. The LinkedIn version carries the card's summary with
 * icon bullets, the strongest item of the scout note and the badges; the X version fits in 280 characters
 * (a link counts as 23 characters on X). The WhatsApp version is a short form of X's, but uses WhatsApp's
 * *bold* instead of emoji and doesn't tag an account.
 */
export function shareText(
  player: PlayerDetail,
  platform: SharePlatform | "whatsapp",
  locale: ShareLocale
) {
  const options = { locale }
  const format = new Intl.NumberFormat(locale)
  const url = localizedUrl(`/u/${player.login}`, locale)
  const ovr = player.ovr
  const role = player.position
  const title = titleText(player.title, locale)
  const rank = format.format(player.ranking.overall)
  const total = format.format(player.ranking.total)

  const strong = strongStat(player.stats, player.rarity)
  const strongLine = strong
    ? m.share_line_strong({ text: strongStatText(strong, locale), value: strong.value }, options)
    : null

  if (platform === "whatsapp") {
    const strongPart = strong
      ? `${m.share_whatsapp_strong({ text: strongStatText(strong, locale), value: strong.value }, options)}\n`
      : ""
    return m.share_whatsapp_text(
      { ovr, role, title, strong: strongPart, rank, total, url },
      options
    )
  }

  if (platform === "x") {
    const strongPart = strongLine ? `${strongLine}\n` : ""
    return m.share_x_text({ ovr, role, title, strong: strongPart, rank, total, url }, options)
  }

  const [strength] = archetypeNote(player.archetype, player.stats, locale).strengths
  const badges = player.badges.slice(0, SHARED_BADGES).map((badge) => badgeName(badge.id, locale))
  // On a card with no strengths or badges, that item isn't written at all.
  const lines = [
    m.share_line_ovr({ ovr, rarity: rarityLabel(player.rarity, locale) }, options),
    strongLine,
    m.share_line_role({ role }, options),
    m.share_line_title({ title }, options),
    m.share_line_rank({ rank, total }, options),
    strength ? m.share_line_note({ note: strength }, options) : null,
    badges.length > 0 ? m.share_line_badges({ badges: badges.join(", ") }, options) : null
  ].filter((line) => line !== null)

  return [
    m.share_intro({}, options),
    lines.join("\n"),
    `${m.share_outro({}, options)}\n${url}`,
    m.share_tags({}, options)
  ].join("\n\n")
}
