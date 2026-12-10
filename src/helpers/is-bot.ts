/** Search engines, link previewers, headless browsers and script clients. */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|phantom|puppeteer|playwright|curl|wget|python|httpclient|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|scrapy/i

/**
 * Does the request look like it did not come from a human browser? Requests without a user agent are
 * also treated as bots; real browsers always send this header.
 */
export function isBot(userAgent: string | undefined): boolean {
  if (!userAgent) return true
  return BOT_PATTERN.test(userAgent)
}
