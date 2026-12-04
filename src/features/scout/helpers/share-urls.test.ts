import { describe, expect, it } from "vitest"

import { whatsappShareUrl, xIntentUrl } from "@/features/scout/helpers/share-urls"

describe("xIntentUrl", () => {
  it("fills in only the text when nothing else is given", () => {
    const text = "My card ⭐\n\nhttps://gitscout.io/u/octocat?x=1&y=2"

    expect(xIntentUrl({ text })).toBe(
      `https://twitter.com/intent/tweet?${new URLSearchParams({ text }).toString()}`
    )
  })

  it("matches the duel share link format, byte for byte", () => {
    const text = "octocat 3 - 2 torvalds"
    const pageUrl = "https://gitscout.io/vs?left=octocat&right=torvalds"
    // The format the duel share link used before it moved to a text-only intent.
    const previous = `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: pageUrl, via: "gitscoutio" }).toString()}`

    expect(xIntentUrl({ text, url: pageUrl, via: "gitscoutio" })).toBe(previous)
  })

  it("leaves out empty url and via parameters", () => {
    const url = new URL(xIntentUrl({ text: "hi", url: "", via: "" }))

    expect(url.searchParams.has("url")).toBe(false)
    expect(url.searchParams.has("via")).toBe(false)
  })
})

describe("whatsappShareUrl", () => {
  it("encodes spaces as %20 and keeps the emoji-free text intact", () => {
    const url = whatsappShareUrl("*87 overall* · Full Stack\nhttps://gitscout.io/u/octocat")
    expect(url.startsWith("https://wa.me/?text=")).toBe(true)
    expect(url).not.toContain("+")
    expect(decodeURIComponent(url.slice("https://wa.me/?text=".length))).toBe(
      "*87 overall* · Full Stack\nhttps://gitscout.io/u/octocat"
    )
  })
})
