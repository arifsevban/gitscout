import { describe, expect, it } from "vitest"

import { analyticsEventSchema, pagePathSchema } from "@/schemas/analytics.schema"

describe("pagePathSchema", () => {
  it("accepts every page of the site, with or without a language", () => {
    const pages = [
      "/",
      "/tr",
      "/leaderboard",
      "/special-cards",
      "/season",
      "/tr/login",
      "/settings",
      "/top",
      "/tr/top/[page]",
      "/league",
      "/league/[code]",
      "/u/shadcn",
      "/vs/shadcn/torvalds"
    ]
    for (const page of pages) expect(pagePathSchema.safeParse(page).success).toBe(true)
  })

  it("rejects real league codes, top segments and unknown paths", () => {
    for (const path of ["/league/a1B2c3", "/top/anything", "/admin", "/login/x", "/llms.txt"]) {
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
