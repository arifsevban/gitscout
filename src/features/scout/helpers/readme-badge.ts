import { BADGE_CARD_SIZES } from "@/features/scout/constants/badge.constants"
import type { BadgeLocale, BadgeSize } from "@/features/scout/schemas/badge.schema"
import * as m from "@/paraglide/messages.js"

/**
 * Parts of the badge code; the settings page row colors it with them. Since English is the default,
 * the language appears in the address only when another language is chosen; existing README addresses don't change.
 */
export function readmeBadgeParts(
  siteUrl: string,
  login: string,
  size: BadgeSize = "mini",
  locale: BadgeLocale = "en"
) {
  const params = new URLSearchParams()
  if (size !== "mini") params.set("size", size)
  if (locale !== "en") params.set("lang", locale)
  const query = params.size > 0 ? `?${params.toString()}` : ""
  return {
    alt: "Gitscout",
    image: `${siteUrl}/badge/${login}.${size === "mini" ? "svg" : "png"}${query}`,
    link: `${siteUrl}/u/${login}`,
    width: size === "mini" ? null : BADGE_CARD_SIZES[size].width
  }
}

/**
 * Badge to add to a profile README. The image and the link carry the same username; the link goes to the
 * player page. The mini badge is Markdown, the cards are HTML: the PNG is rendered at double resolution, so it
 * needs to be scaled down with `width`. The formats must stay the same as the examples in `public/llms.txt`.
 */
export function readmeBadgeSnippet(
  siteUrl: string,
  login: string,
  size: BadgeSize = "mini",
  locale: BadgeLocale = "en"
): string {
  const { alt, image, link, width } = readmeBadgeParts(siteUrl, login, size, locale)
  return width === null
    ? `[![${alt}](${image})](${link})`
    : `<a href="${link}"><img src="${image}" alt="${alt}" width="${width}"></a>`
}

/**
 * The AI prompt that adds the badge to the README: the mini strip has its own, the cards name their size. A
 * language other than English is appended, so the agent asks for the badge in that language.
 */
export function readmeBadgePrompt(
  siteUrl: string,
  login: string,
  size: BadgeSize,
  locale: BadgeLocale = "en"
): string {
  const url = `${siteUrl}/llms.txt`
  const prompt =
    size === "mini"
      ? m.readme_prompt({ url, username: login })
      : m.readme_prompt_card({ url, username: login, size })
  return locale === "en" ? prompt : `${prompt} ${m.readme_prompt_lang({ lang: locale })}`
}
