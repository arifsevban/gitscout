import { describe, expect, it } from "vitest"

import { parseInline, parseRichText } from "@/features/scout/helpers/rich-text"

describe("parseInline", () => {
  it("splits bold, italic and code marks", () => {
    expect(parseInline("a **b** _c_ `d`")).toEqual([
      { kind: "text", value: "a " },
      { kind: "strong", value: "b" },
      { kind: "text", value: " " },
      { kind: "em", value: "c" },
      { kind: "text", value: " " },
      { kind: "code", value: "d" }
    ])
  })

  it("keeps apostrophes and stray marks as text", () => {
    expect(parseInline("commit'ler * x")).toEqual([{ kind: "text", value: "commit'ler * x" }])
  })
})

describe("parseRichText", () => {
  it("groups list lines and separates paragraphs and notes", () => {
    const blocks = parseRichText("Intro\n- one\n- **two**\n\n> tip\nEnd")
    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "list", "note", "paragraph"])
    expect(blocks[1]).toEqual({
      kind: "list",
      items: [[{ kind: "text", value: "one" }], [{ kind: "strong", value: "two" }]]
    })
  })
})
