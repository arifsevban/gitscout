/** The AI coding tools we recognize from a commit's authors, keyed by the icon under `public/icons/ai/`. */
export const AI_TOOLS = ["claude", "cursor", "copilot", "codex", "devin", "jules"] as const

export type AiTool = (typeof AI_TOOLS)[number]

/**
 * Commit author and co-author emails each tool writes. Claude Code and Cursor add a `Co-Authored-By` trailer to
 * the developer's own commit; the others push commits as their own app account.
 */
export const AI_TOOL_EMAILS = {
  "noreply@anthropic.com": "claude",
  "cursoragent@cursor.com": "cursor",
  "198982749+Copilot@users.noreply.github.com": "copilot",
  "199175422+chatgpt-codex-connector[bot]@users.noreply.github.com": "codex",
  "158243242+devin-ai-integration[bot]@users.noreply.github.com": "devin",
  "161369871+google-labs-jules[bot]@users.noreply.github.com": "jules"
} as const satisfies Record<string, AiTool>

/** Display names; Claude shows its model from the trailer ("Claude Opus 5.5") when it gives one. */
export const AI_TOOL_NAMES = {
  claude: "Claude",
  cursor: "Cursor",
  copilot: "GitHub Copilot",
  codex: "OpenAI Codex",
  devin: "Devin",
  jules: "Google Jules"
} as const satisfies Record<AiTool, string>

/** Icons with a separate file for the light theme (`<icon>-light.svg`). */
export const AI_TOOL_LIGHT_ICONS: readonly AiTool[] = ["cursor", "copilot", "codex"]

/** Icon file per tool under `public/icons/ai/`. */
export const AI_TOOL_ICONS = {
  claude: "claude",
  cursor: "cursor",
  copilot: "copilot",
  codex: "openai",
  devin: "devin",
  jules: "gemini"
} as const satisfies Record<AiTool, string>

/** Below this many sampled commits a share says little, so the profile hides the block. */
export const AI_MIN_SAMPLE = 10
