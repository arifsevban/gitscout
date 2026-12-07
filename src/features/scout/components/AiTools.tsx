import {
  AI_MIN_SAMPLE,
  AI_TOOL_ICONS,
  AI_TOOL_NAMES
} from "@/features/scout/constants/ai-tools.constants"
import type { AiTool } from "@/features/scout/constants/ai-tools.constants"
import { toolShares } from "@/features/scout/helpers/ai-tools"
import type { AiToolUsage } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type AiToolsProps = {
  usage: AiToolUsage | undefined
}

/** The tool's svgl.app icon, or its initial without one; decorative, since the name is written beside it. */
function ToolIcon({ tool }: { tool: AiTool }) {
  const icon = AI_TOOL_ICONS[tool]
  if (!icon) {
    return (
      <span
        aria-hidden
        className="grid size-4 shrink-0 place-items-center rounded-sm bg-muted text-[10px] font-semibold"
      >
        {AI_TOOL_NAMES[tool].charAt(0)}
      </span>
    )
  }
  return (
    <img
      src={`/icons/ai/${icon}.svg`}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      className="size-4 shrink-0 object-contain"
    />
  )
}

/**
 * The AI tools seen as author or co-author on the player's recent commits, and their share. Hidden when the
 * sample is small or no tool shows up: a commit without a trailer doesn't mean the work had no AI.
 */
export function AiTools({ usage }: AiToolsProps) {
  if (!usage || usage.commits < AI_MIN_SAMPLE || usage.assisted === 0) return null

  const percent = new Intl.NumberFormat(getLocale(), { style: "percent", maximumFractionDigits: 0 })
  const count = new Intl.NumberFormat(getLocale())
  const share = usage.assisted / usage.commits

  return (
    <section className="surface flex flex-col gap-4 p-4" aria-labelledby="ai-tools-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="ai-tools-heading" className="text-sm font-medium">
          {m.ai_tools_heading()}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {m.ai_tools_sample({ total: count.format(usage.commits) })}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-3xl font-semibold tabular-nums">{percent.format(share)}</span>
        <span className="text-sm text-muted-foreground">{m.ai_tools_share()}</span>
      </div>

      <ul className="flex flex-col gap-3">
        {toolShares(usage).map((item) => (
          <li key={item.tool} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-sm">
              <ToolIcon tool={item.tool} />
              <span lang="en" className="min-w-0 flex-1 truncate font-medium">
                {AI_TOOL_NAMES[item.tool]}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {/* A tool seen once among hundreds of commits would round to 0%. */}
                {item.share < 0.005 ? `<${percent.format(0.01)}` : percent.format(item.share)}
              </span>
            </div>
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-foreground/70"
                style={{ width: `${Math.min(Math.max(item.share * 100, 2), 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="text-xs text-pretty text-muted-foreground">{m.ai_tools_note()}</p>
    </section>
  )
}
