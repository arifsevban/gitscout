import { describe, expect, it } from "vitest"

import { loginErrorFor, readCallback } from "@/helpers/sign-in-outcome"

describe("readCallback", () => {
  it("returns the code GitHub sent back", () => {
    expect(readCallback(new URLSearchParams("code=abc123"))).toEqual({ code: "abc123" })
  })

  it("reads a Cancel on GitHub as denied", () => {
    const params = new URLSearchParams("error=access_denied&error_description=The+user+denied")
    expect(readCallback(params)).toEqual({ reason: "denied" })
  })

  it("counts any other way back without a code as no_code", () => {
    expect(readCallback(new URLSearchParams(""))).toEqual({ reason: "no_code" })
    expect(readCallback(new URLSearchParams("error=server_error"))).toEqual({ reason: "no_code" })
  })

  it("refuses an oversized code", () => {
    expect(readCallback(new URLSearchParams(`code=${"a".repeat(513)}`))).toEqual({
      reason: "no_code"
    })
  })
})

describe("loginErrorFor", () => {
  it("shows a Cancel as cancelled and everything else as failed", () => {
    expect(loginErrorFor("denied")).toBe("cancelled")
    expect(loginErrorFor("no_code")).toBe("failed")
    expect(loginErrorFor("sync")).toBe("failed")
  })
})
