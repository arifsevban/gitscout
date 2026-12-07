import { describe, expect, it } from "vitest"

import {
  aiToolsOf,
  canonicalModel,
  namedModels,
  summarizeAiTools
} from "@/features/scout/helpers/ai-tools"

const me = { name: "Ada", email: "ada@example.com" }

describe("canonicalModel", () => {
  it.each([
    ["Claude Opus 5.5", "Claude Opus 5.5"],
    ["claude-sonnet-4-5-20250929", "Claude Sonnet 4.5"],
    ["gpt-6.2-sol", "GPT-6.2 Sol"],
    ["gpt-4o", "GPT-4o"],
    ["gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite"],
    ["Gemini 3.8 Flash", "Gemini 3.8 Flash"],
    ["gemini-4-neon", "Gemini 4 Neon"],
    ["Grok 4", "Grok 4"],
    ["deepseek-v4-flash", "DeepSeek V4 Flash"],
    ["qwen3-coder", "Qwen 3 Coder"]
  ])("reads %s as %s", (raw, name) => {
    expect(canonicalModel(raw)?.name).toBe(name)
  })

  it.each(["Claude", "Gemini", "Cursor", "nemotron-3-ultra", "Claude <b>x</b>"])(
    "knows no model in %s",
    (raw) => {
      expect(canonicalModel(raw)).toBeNull()
    }
  )
})

describe("aiToolsOf", () => {
  it("reads Claude's model from the co-author trailer", () => {
    expect(aiToolsOf([me, { name: "Claude Opus 5.5", email: "noreply@anthropic.com" }])).toEqual([
      { tool: "claude", name: "Claude Opus 5.5" }
    ])
  })

  it("falls back to the tool name when the trailer names no known model", () => {
    expect(aiToolsOf([{ name: "Claude <b>x</b>", email: "NoReply@Anthropic.com" }])).toEqual([
      { tool: "claude", name: "Claude" }
    ])
  })

  it("reads the model each tool writes in its own way", () => {
    expect(
      aiToolsOf([
        { name: "Grok 4 via Cursor", email: "noreply@cursor.com" },
        { name: "Antigravity gemini-4-neon", email: "noreply@google.com" },
        { name: "Codex gpt-6.2-sol", email: "noreply@openai.com" },
        { name: "aider (openrouter/deepseek/deepseek-v4-flash:free)", email: "aider@aider.chat" }
      ])
    ).toEqual([
      { tool: "cursor", name: "Grok 4" },
      { tool: "gemini", name: "Gemini 4 Neon" },
      { tool: "codex", name: "GPT-6.2 Sol" },
      { tool: "aider", name: "DeepSeek V4 Flash" }
    ])
  })

  it("finds tools without a model and ignores people and bots", () => {
    expect(
      aiToolsOf([
        me,
        { name: "Cursor Agent", email: "cursoragent@cursor.com" },
        { name: "Copilot", email: "198982749+Copilot@users.noreply.github.com" },
        { name: "Sundar", email: "sundar@google.com" },
        { name: "Sam", email: "sam@openai.com" },
        { name: "dependabot", email: "49699333+dependabot[bot]@users.noreply.github.com" }
      ])
    ).toEqual([
      { tool: "cursor", name: "Cursor" },
      { tool: "copilot", name: "GitHub Copilot" }
    ])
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
          { tool: "cursor", name: "Grok 4", commits: 1 }
        ]
      })
    ).toEqual([
      { tool: "claude", name: "Claude Opus 5.5", commits: 3, family: "claude", share: 0.75 },
      { tool: "cursor", name: "Grok 4", commits: 1, family: "grok", share: 0.25 }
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
