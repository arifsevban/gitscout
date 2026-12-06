import { describe, expect, it } from "vitest"

import en from "@/messages/en.json"
import tr from "@/messages/tr.json"

/**
 * Wording the copy decisions fixed, plus the raw score's 0–100 scale, which no constant holds. Every
 * other number on the About page comes from the scoring constants through a placeholder.
 */
const ALLOWED = [/son 1 yıl/gi, /last 12 months/gi, /0–\u2060?100/g]

function strayDigits(messages: Record<string, unknown>): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    if (!key.startsWith("about_") || typeof value !== "string") return []
    const text = ALLOWED.reduce(
      (rest, pattern) => rest.replace(pattern, ""),
      value.replace(/\{[^}]*\}/g, "")
    )
    return /\d/.test(text) ? [key] : []
  })
}

describe("about messages", () => {
  it("take numbers from placeholders, not typed into the copy", () => {
    expect(strayDigits(tr)).toEqual([])
    expect(strayDigits(en)).toEqual([])
  })
})
