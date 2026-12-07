import { AI_TOOL_EMAILS, AI_TOOL_NAMES } from "@/features/scout/constants/ai-tools.constants"
import type { AiTool } from "@/features/scout/constants/ai-tools.constants"
import type { AiToolUsage } from "@/features/scout/types/player.types"

type CommitAuthor = { name: string | null; email: string | null }

/** The trailer's name is free text, so only a plain "Claude <Model> <version>" is kept as the model. */
const CLAUDE_MODEL = /^Claude(?: (?:Opus|Sonnet|Haiku|Fable))?(?: \d+(?:\.\d+)?)?$/

// Git keeps the email as typed, so the match ignores case.
const TOOL_BY_EMAIL = new Map<string, AiTool>(
  Object.entries(AI_TOOL_EMAILS).map(([email, tool]) => [email.toLowerCase(), tool])
)

/** The AI tools among a commit's authors, as `tool` plus the model name shown on the profile. */
export function aiToolsOf(authors: CommitAuthor[]): { tool: AiTool; name: string }[] {
  const found = new Map<string, { tool: AiTool; name: string }>()
  for (const author of authors) {
    const tool = TOOL_BY_EMAIL.get(author.email?.toLowerCase() ?? "")
    if (!tool) continue
    const trimmed = author.name?.trim() ?? ""
    const name = tool === "claude" && CLAUDE_MODEL.test(trimmed) ? trimmed : AI_TOOL_NAMES[tool]
    found.set(name, { tool, name })
  }
  return [...found.values()]
}

/**
 * The entries that name a model, each with its share among them. A tool alone (Cursor, a bare "Claude") says
 * nothing about the model, so it counts toward the AI share but not here.
 */
export function namedModels(
  usage: AiToolUsage
): (AiToolUsage["tools"][number] & { share: number })[] {
  const models = usage.tools.filter((item) => item.name !== AI_TOOL_NAMES[item.tool])
  const total = models.reduce((sum, item) => sum + item.commits, 0)
  return models.map((item) => ({ ...item, share: item.commits / total }))
}

/**
 * Sums sampled commits into an AI usage summary: how many commits, how many had an AI tool as author or
 * co-author, and per model how many commits it appeared in, most used first.
 */
export function summarizeAiTools(commitTools: { tool: AiTool; name: string }[][]): AiToolUsage {
  const counts = new Map<string, { tool: AiTool; name: string; commits: number }>()
  let assisted = 0
  for (const tools of commitTools) {
    if (tools.length > 0) assisted += 1
    for (const { tool, name } of tools) {
      const current = counts.get(name)
      counts.set(name, { tool, name, commits: (current?.commits ?? 0) + 1 })
    }
  }
  return {
    commits: commitTools.length,
    assisted,
    tools: [...counts.values()].sort((a, b) => b.commits - a.commits)
  }
}
