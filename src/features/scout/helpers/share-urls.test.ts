import { describe, expect, it } from "vitest"

import { linkedInShareUrl, xIntentUrl } from "@/features/scout/helpers/share-urls"

describe("xIntentUrl", () => {
  it("fills in only the text when nothing else is given", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"

    expect(xIntentUrl({ text })).toBe(
      `https://twitter.com/intent/tweet?${new URLSearchParams({ text }).toString()}`
    )
  })

  it("matches the duel share link it replaced, byte for byte", () => {
    const text = "octocat 3 - 2 torvalds"
    const pageUrl = "https://gitscout.io/vs?left=octocat&right=torvalds"
    // The format of the removed SHARE_TARGETS[0].buildUrl.
    const previous = `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: pageUrl, via: "gitscoutio" }).toString()}`

    expect(xIntentUrl({ text, url: pageUrl, via: "gitscoutio" })).toBe(previous)
  })

  it("leaves out empty url and via parameters", () => {
    const url = new URL(xIntentUrl({ text: "hi", url: "", via: "" }))

    expect(url.searchParams.has("url")).toBe(false)
    expect(url.searchParams.has("via")).toBe(false)
  })
})

describe("linkedInShareUrl", () => {
  it("opens the composer with the whole text, line breaks and link included", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"
    const url = new URL(linkedInShareUrl(text))

    expect(url.origin + url.pathname).toBe("https://www.linkedin.com/feed/")
    expect(url.searchParams.get("shareActive")).toBe("true")
    expect(url.searchParams.get("text")).toBe(text)
  })
})
