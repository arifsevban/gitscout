import { describe, expect, it } from "vitest"

import { analyticsEventSchema, pagePathSchema } from "@/schemas/analytics.schema"

describe("pagePathSchema", () => {
  it("accepts every page of the site, with or without a language", () => {
    const pages = [
      "/",
      "/tr",
      "/leaderboard",
      "/special-cards",
      "/recap",
      "/tr/recap",
      "/tr/login",
      "/settings",
      "/top",
      "/tr/top/[page]",
      "/league",
      "/league/[code]",
      "/u/shadcn",
      "/u/shadcn/recap",
      "/tr/u/shadcn/recap/",
      "/vs/shadcn/torvalds"
    ]
    for (const page of pages) expect(pagePathSchema.safeParse(page).success).toBe(true)
  })

  it("rejects real league codes, top segments and unknown paths", () => {
    for (const path of [
      "/league/a1B2c3",
      "/top/anything",
      "/admin",
      "/login/x",
      "/llms.txt",
      // Only a redirect now; it never renders a page to count.
      "/season",
      "/u/shadcn/season",
      "/u/shadcn/recap/x"
    ]) {
      expect(pagePathSchema.safeParse(path).success).toBe(false)
    }
  })
})

describe("analyticsEventSchema", () => {
  it("accepts the events the site sends", () => {
    expect(
      analyticsEventSchema.safeParse({ name: "card_shared", login: "shadcn", target: "x" }).success
    ).toBe(true)
    expect(
      analyticsEventSchema.safeParse({ name: "card_request_failed", reason: "github:not-found" })
        .success
    ).toBe(true)
  })

  it("accepts a sign-in only from a known place", () => {
    const event = { name: "sign_in_started", placement: "login" }
    expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    expect(analyticsEventSchema.safeParse({ ...event, placement: "elsewhere" }).success).toBe(false)
  })

  it("rejects free text in logins, reasons and share targets", () => {
    expect(
      analyticsEventSchema.safeParse({ name: "card_downloaded", login: "not a login!" }).success
    ).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "card_request_failed", reason: "anything goes" })
        .success
    ).toBe(false)
    expect(
      analyticsEventSchema.safeParse({ name: "card_shared", login: "shadcn", target: "spam" })
        .success
    ).toBe(false)
  })
})

describe("recap events", () => {
  const base = { login: "shadcn", year: 2026 }

  it("accepts the recap events with a login and a year", () => {
    for (const event of [
      { name: "recap_story_opened", ...base, from: "button" },
      { name: "recap_story_opened", ...base, from: "preview" },
      { name: "recap_finale_reached", ...base },
      { name: "recap_image_downloaded", ...base, source: "story", image: "place" },
      { name: "recap_image_downloaded", ...base, source: "story", image: "languageRank" }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true)
    }
  })

  it("rejects free text, odd years and unknown screens", () => {
    for (const event of [
      { name: "recap_finale_reached", login: "not a login!", year: 2026 },
      { name: "recap_finale_reached", login: "shadcn", year: 1999 },
      { name: "recap_finale_reached", login: "shadcn", year: 2025 },
      { name: "recap_finale_reached", login: "shadcn" },
      { name: "recap_story_opened", ...base, from: "email" },
      { name: "recap_image_downloaded", ...base, source: "story", image: "anything" },
      // Saving happens only inside the story now; the page buttons and the video are gone.
      { name: "recap_image_downloaded", ...base, source: "page", image: "place" },
      { name: "recap_video_downloaded", ...base }
    ]) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(false)
    }
  })
})
