import { describe, expect, it } from "vitest"

import { aiToolsOf, namedModels, summarizeAiTools } from "@/features/scout/helpers/ai-tools"

const me = { name: "Ada", email: "ada@example.com" }

describe("aiToolsOf", () => {
  it("reads Claude's model from the co-author trailer", () => {
    expect(aiToolsOf([me, { name: "Claude Opus 5.5", email: "noreply@anthropic.com" }])).toEqual([
      { tool: "claude", name: "Claude Opus 5.5" }
    ])
  })

  it("falls back to the tool name when the trailer's name is not a plain model", () => {
    expect(aiToolsOf([{ name: "Claude <b>x</b>", email: "NoReply@Anthropic.com" }])).toEqual([
      { tool: "claude", name: "Claude" }
    ])
  })

  it("finds Cursor and ignores people and bots", () => {
    expect(
      aiToolsOf([
        me,
        { name: "Cursor Agent", email: "cursoragent@cursor.com" },
        { name: "dependabot", email: "49699333+dependabot[bot]@users.noreply.github.com" }
      ])
    ).toEqual([{ tool: "cursor", name: "Cursor" }])
  })
})

describe("namedModels", () => {
  it("keeps only named models and shares them among themselves", () => {
    expect(
      namedModels({
        commits: 10,
        assisted: 8,
        tools: [
          { tool: "claude", name: "Claude Opus 5.5", commits: 3 },
          { tool: "cursor", name: "Cursor", commits: 3 },
          { tool: "claude", name: "Claude", commits: 1 },
          { tool: "claude", name: "Claude Sonnet 5.5", commits: 1 }
        ]
      })
    ).toEqual([
      { tool: "claude", name: "Claude Opus 5.5", commits: 3, share: 0.75 },
      { tool: "claude", name: "Claude Sonnet 5.5", commits: 1, share: 0.25 }
    ])
  })
})

describe("summarizeAiTools", () => {
  it("counts assisted commits once and each model per commit, most used first", () => {
    const claude = { tool: "claude", name: "Claude Opus 5.5" } as const
    const cursor = { tool: "cursor", name: "Cursor" } as const
    expect(summarizeAiTools([[claude], [claude, cursor], [], [cursor], [claude]])).toEqual({
      commits: 5,
      assisted: 4,
      tools: [
        { ...claude, commits: 3 },
        { ...cursor, commits: 2 }
      ]
    })
  })
})
