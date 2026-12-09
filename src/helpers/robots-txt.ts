/**
 * Pages search engines skip, under each language prefix. Duel pairs, recaps and card images are one page per
 * player (or pair of players): crawlers walking them drew thousands of pages a day that no search leads to.
 * Profiles, lists and the site's own pages stay open.
 */
const LOCALIZED_DISALLOW = [
  "/vs/",
  "/vs?",
  "/u/*/recap",
  "/u/*/season",
  "/og/",
  "/league",
  "/settings",
  "/login",
  "/thanks"
]

/** Company leagues are public pages, unlike a person's own leagues. */
const LOCALIZED_ALLOW = ["/league/c/"]

/** Served without a language prefix. */
const ROOT_DISALLOW = ["/badge/", "/api/", "/auth/", "/_serverFn/"]

/**
 * Link preview bots read the robots file too; their own group lets them fetch every page and card image, so
 * shared links keep their pictures.
 */
const PREVIEW_BOTS = [
  "Twitterbot",
  "facebookexternalhit",
  "Facebot",
  "LinkedInBot",
  "Slackbot",
  "Slackbot-LinkExpanding",
  "Discordbot",
  "TelegramBot",
  "WhatsApp"
]

/** The robots file for the given site origin and language prefixes ("" for the default language). */
export function robotsTxt(siteUrl: string, prefixes: readonly string[]): string {
  const localized = (paths: readonly string[]) =>
    prefixes.flatMap((prefix) => paths.map((path) => `${prefix}${path}`))
  const lines = [
    ...PREVIEW_BOTS.map((bot) => `User-agent: ${bot}`),
    "Allow: /",
    "",
    "User-agent: *",
    ...localized(LOCALIZED_ALLOW).map((path) => `Allow: ${path}`),
    ...[...localized(LOCALIZED_DISALLOW), ...ROOT_DISALLOW].map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    ""
  ]
  return lines.join("\n")
}
