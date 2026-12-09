import { describe, expect, it } from "vitest"

import { robotsTxt } from "@/helpers/robots-txt"

const body = robotsTxt("https://gitscout.io", ["", "/tr"])
const groups = body.split("\n\n")

describe("robotsTxt", () => {
  it("lets link preview bots fetch everything, card images included", () => {
    expect(groups[0]).toContain("User-agent: Twitterbot")
    expect(groups[0]).toContain("User-agent: LinkedInBot")
    expect(groups[0]).toContain("Allow: /")
    expect(groups[0]).not.toContain("Disallow")
  })

  it("keeps search engines off per-player pages in every language", () => {
    for (const path of ["/vs/", "/u/*/recap", "/og/", "/tr/vs/", "/tr/u/*/recap", "/tr/og/"]) {
      expect(groups[1]).toContain(`Disallow: ${path}\n`)
    }
  })

  it("leaves profiles and company leagues open", () => {
    expect(groups[1]).not.toMatch(/Disallow: (\/tr)?\/u\/\n/)
    expect(groups[1]).toContain("Allow: /league/c/")
    expect(groups[1]).toContain("Allow: /tr/league/c/")
  })

  it("points to the sitemap", () => {
    expect(body).toContain("Sitemap: https://gitscout.io/sitemap.xml")
  })
})
