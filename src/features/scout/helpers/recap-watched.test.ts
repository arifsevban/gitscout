import { afterEach, describe, expect, it, vi } from "vitest"

import {
  isRecapWatched,
  markRecapWatched,
  subscribeRecapWatched
} from "@/features/scout/helpers/recap-watched"

describe("recap watched", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it("counts a recap as unwatched until its story reaches the end", () => {
    expect(isRecapWatched("octocat", 2026)).toBe(false)
  })

  it("remembers a watched recap by player and year, and tells whoever listens", () => {
    const onChange = vi.fn()
    const unsubscribe = subscribeRecapWatched(onChange)
    markRecapWatched("Octocat", 2026)
    unsubscribe()

    expect(isRecapWatched("octocat", 2026)).toBe(true)
    expect(isRecapWatched("octocat", 2025)).toBe(false)
    expect(isRecapWatched("torvalds", 2026)).toBe(false)
    expect(onChange).toHaveBeenCalledOnce()
  })

  it("treats blocked storage as unwatched and never throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked")
    })
    expect(() => markRecapWatched("octocat", 2026)).not.toThrow()
    expect(isRecapWatched("octocat", 2026)).toBe(false)
  })
})
