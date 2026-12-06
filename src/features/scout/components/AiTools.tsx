import { cn } from "cn"

import {
  AI_MIN_SAMPLE,
  AI_TOOL_ICONS,
  AI_TOOL_LIGHT_ICONS
} from "@/features/scout/constants/ai-tools.constants"
import type { AiTool } from "@/features/scout/constants/ai-tools.constants"
import type { AiToolUsage } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type AiToolsProps = {
  usage: AiToolUsage | undefined
}

/** The tool's svgl.app icon; decorative, since the name is written beside it. */
function AiToolIcon({ tool }: { tool: AiTool }) {
  const icon = AI_TOOL_ICONS[tool]
  const hasLight = AI_TOOL_LIGHT_ICONS.includes(tool)
  const img = (src: string, className?: string) => (
    <img
      src={src}
      alt=""
      width={16}
      height={16}
      loading="lazy"
      className={cn("size-4 shrink-0 object-contain", className)}
    />
  )
  if (!hasLight) return img(`/icons/ai/${icon}.svg`)
  return (
    <>
      {img(`/icons/ai/${icon}-light.svg`, "dark:hidden")}
      {img(`/icons/ai/${icon}.svg`, "hidden dark:block")}
    </>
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
        {usage.tools.map((item) => {
          const toolShare = item.commits / usage.assisted
          return (
            <li key={item.name} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-sm">
                <AiToolIcon tool={item.tool} />
                <span lang="en" className="min-w-0 flex-1 truncate font-medium">
                  {item.name}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {percent.format(toolShare)}
                </span>
              </div>
              <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-foreground/70"
                  style={{ width: `${Math.max(toolShare * 100, 2)}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <p className="text-xs text-pretty text-muted-foreground">{m.ai_tools_note()}</p>
    </section>
  )
}
