import { describe, expect, it } from "vitest"

import { linkedInShareUrl } from "@/features/scout/helpers/linkedin-share-url"

describe("linkedInShareUrl", () => {
  it("opens the composer with the whole text, line breaks and link included", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"
    const url = new URL(linkedInShareUrl(text))

    expect(url.origin + url.pathname).toBe("https://www.linkedin.com/feed/")
    expect(url.searchParams.get("shareActive")).toBe("true")
    expect(url.searchParams.get("text")).toBe(text)
  })
})
