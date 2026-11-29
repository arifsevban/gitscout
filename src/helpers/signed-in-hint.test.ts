import { afterEach, describe, expect, it, vi } from "vitest"

import { rememberSignedIn, signedInHintScript } from "@/helpers/signed-in-hint"

const root = document.documentElement
const runHeadScript = () => {
  root.removeAttribute("data-signed-in")
  new Function(signedInHintScript)()
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  root.removeAttribute("data-signed-in")
})

describe("signed-in hint", () => {
  it("starts signed out when nothing is remembered", () => {
    runHeadScript()
    expect(root.hasAttribute("data-signed-in")).toBe(false)
  })

  it("marks the next page load after a signed-in answer", () => {
    rememberSignedIn(true)
    runHeadScript()
    expect(root.hasAttribute("data-signed-in")).toBe(true)
  })

  it("forgets after signing out", () => {
    rememberSignedIn(true)
    rememberSignedIn(false)
    expect(root.hasAttribute("data-signed-in")).toBe(false)
    runHeadScript()
    expect(root.hasAttribute("data-signed-in")).toBe(false)
  })

  it("doesn't throw when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError")
    })
    expect(() => rememberSignedIn(true)).not.toThrow()
    expect(runHeadScript).not.toThrow()
  })
})
