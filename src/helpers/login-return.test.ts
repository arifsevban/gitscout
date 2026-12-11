import { describe, expect, it } from "vitest"

import { loginReturnPath } from "@/helpers/login-return"

describe("loginReturnPath", () => {
  it("resolves a known page", () => {
    expect(loginReturnPath("season")).toBe("/recap")
    expect(loginReturnPath("settings")).toBe("/settings")
    expect(loginReturnPath("history")).toBe("/history")
  })

  it("resolves a league invite by its code", () => {
    expect(loginReturnPath("league")).toBe("/league")
    expect(loginReturnPath("league:abcdefgh23")).toBe("/league/abcdefgh23")
  })

  it("ignores a malformed league code", () => {
    expect(loginReturnPath("league:")).toBeUndefined()
    expect(loginReturnPath("league:../settings")).toBeUndefined()
    expect(loginReturnPath("league:abcdefgh2")).toBeUndefined()
    expect(loginReturnPath("league:abcdefgh23\n")).toBeUndefined()
    expect(loginReturnPath("league://example.com")).toBeUndefined()
  })

  it("returns to a company league only for a well-formed slug", () => {
    expect(loginReturnPath("company:trendyol")).toBe("/league/c/trendyol")
    expect(loginReturnPath("company:red-hat")).toBe("/league/c/red-hat")
    expect(loginReturnPath("company:../settings")).toBeUndefined()
    expect(loginReturnPath("company:Trendyol")).toBeUndefined()
    expect(loginReturnPath("company:")).toBeUndefined()
  })

  it("ignores anything outside the fixed list", () => {
    expect(loginReturnPath(undefined)).toBeUndefined()
    expect(loginReturnPath("/season")).toBeUndefined()
    expect(loginReturnPath("https://example.com")).toBeUndefined()
    expect(loginReturnPath("//example.com")).toBeUndefined()
    expect(loginReturnPath("toString")).toBeUndefined()
  })
})
