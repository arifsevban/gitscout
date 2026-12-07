import { Link } from "@tanstack/react-router"
import { Info } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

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

/** A share as a thin bar on a muted track; decorative, since the percentage is written beside it. */
function Bar({ share, className }: { share: number; className: string }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-full bg-muted">
      <div
        className={cn("rounded-full", className)}
        style={{ width: `${Math.min(Math.max(share * 100, 2), 100)}%` }}
      />
    </div>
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
  // A tool seen once among hundreds of commits would round to 0%.
  const format = (value: number) =>
    value < 0.005 ? `<${percent.format(0.01)}` : percent.format(value)

  return (
    <section className="surface flex flex-col gap-4 p-4" aria-labelledby="ai-tools-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="ai-tools-heading" className="flex items-center gap-1.5 text-sm font-medium">
          {m.ai_tools_heading()}
          <Link
            to="/{-$lang}/privacy"
            params={{ lang: getLangParam() }}
            hash="ai-assist"
            title={m.ai_tools_info()}
            className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Info aria-hidden className="size-3.5" />
            <span className="sr-only">{m.ai_tools_info()}</span>
          </Link>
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
                {item.label}
              </span>
              <span className="text-muted-foreground tabular-nums">{format(item.share)}</span>
            </div>
            <Bar share={item.share} className="h-1.5 bg-foreground/70" />
            {item.models.length > 0 ? (
              // The tool's models, quieter than the tool row so the tools read first.
              <ul className="mt-1 flex flex-col gap-2 pl-6">
                {[
                  ...item.models,
                  ...(item.other > 0
                    ? [{ name: m.ai_tools_other(), share: item.other, isOther: true }]
                    : [])
                ].map((model) => (
                  <li key={model.name} className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span
                        lang={"isOther" in model ? undefined : "en"}
                        className="min-w-0 flex-1 truncate"
                      >
                        {model.name}
                      </span>
                      <span className="tabular-nums">{format(model.share)}</span>
                    </div>
                    <Bar share={model.share} className="h-0.5 bg-foreground/50" />
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>

      <p className="text-xs text-pretty text-muted-foreground">{m.ai_tools_note()}</p>
    </section>
  )
}
