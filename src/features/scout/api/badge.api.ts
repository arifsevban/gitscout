import { badgeCacheHeaders } from "@/features/scout/api/badge-cache"
import { redirectTo } from "@/features/scout/api/og-image.api"
import { getBadgePlayer } from "@/features/scout/api/players.functions"
import { canonicalUrl } from "@/features/scout/helpers/canonical-url"
import { codeBadgeSvg, unrankedCodeBadgeSvg } from "@/features/scout/helpers/code-badge-svg"
import { playerBadgeSvg, unrankedBadgeSvg } from "@/features/scout/helpers/player-badge"
import type { BadgeLocale, BadgeType, CodeBadgeSize } from "@/features/scout/schemas/badge.schema"
import { usernameSchema } from "@/features/scout/schemas/player.schema"

/**
 * Since usernames stay in READMEs for years, an unknown or invalid name also returns 200 and
 * the "not ranked" badge; a 404 would show as a broken image on GitHub.
 */
type SvgBadgeOptions = {
  locale?: BadgeLocale | undefined
  /** `card` (default) is the mini strip; `code` is the code snippet. */
  type?: BadgeType | undefined
  /** Only the code badge has sizes; the strip drops it from the address. */
  size?: CodeBadgeSize | undefined
}

/** README badge. The TTL is short because GitHub caches the image in its own proxy. */
export async function playerBadgeResponse(
  username: string,
  url: URL,
  { locale: requestedLocale, type = "card", size }: SvgBadgeOptions = {}
): Promise<Response> {
  const parsed = usernameSchema.safeParse(username)
  const entry = parsed.success ? await getBadgePlayer(parsed.data) : null
  // Only the stored login and a non-English `lang` make a cacheable URL; see the PNG badge.
  // An invalid name keeps its path; only valid logins are rewritten, so nothing odd lands in Location.
  const login = entry?.player.login ?? (parsed.success ? parsed.data.toLowerCase() : null)
  // Defaults are left out, so the pasted snippet (see `readmeBadgeParts`) is canonical as it is.
  const isCode = type === "code"
  const canonical = canonicalUrl(
    url,
    {
      type: isCode ? "code" : undefined,
      size: isCode && size !== "medium" ? size : undefined,
      lang: requestedLocale === "en" ? undefined : requestedLocale
    },
    login ? `/badge/${login}.svg` : url.pathname
  )
  if (canonical) return redirectTo(canonical)

  const locale = requestedLocale ?? "en"
  const svg = isCode
    ? entry
      ? codeBadgeSvg(entry.player, { size, locale })
      : unrankedCodeBadgeSvg({ size, locale })
    : entry
      ? playerBadgeSvg({ ...entry.player, locale })
      : unrankedBadgeSvg(locale)
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      ...badgeCacheHeaders(login, entry?.player ?? null)
    }
  })
}
