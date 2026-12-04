const X_INTENT = "https://twitter.com/intent/tweet"

type XIntent = {
  text: string
  /** Link X appends after the text; omit it when the text already ends with one. */
  url?: string
  /** Account credited as "via @handle", without the @. */
  via?: string
}

/** Opens X's post composer with the text filled in. Parameters keep the order text, url, via. */
export function xIntentUrl({ text, url, via }: XIntent) {
  const params = new URLSearchParams({ text })
  if (url) params.set("url", url)
  if (via) params.set("via", via)
  return `${X_INTENT}?${params.toString()}`
}
