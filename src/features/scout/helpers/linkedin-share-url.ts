/**
 * Opens LinkedIn's post composer with the text filled in; a link inside the text becomes the preview.
 * The older share-offsite link takes only a URL and now leaves an empty page.
 */
export function linkedInShareUrl(text: string) {
  return `https://www.linkedin.com/feed/?${new URLSearchParams({ shareActive: "true", text }).toString()}`
}
