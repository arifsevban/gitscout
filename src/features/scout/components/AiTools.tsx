import {
  AI_MIN_MODEL_COVERAGE,
  AI_MIN_SAMPLE,
  AI_MODEL_FAMILIES
} from "@/features/scout/constants/ai-tools.constants"
import type { AiModelFamily } from "@/features/scout/constants/ai-tools.constants"
import { namedModels } from "@/features/scout/helpers/ai-tools"
import type { AiToolUsage } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type AiToolsProps = {
  usage: AiToolUsage | undefined
}

/** The model family's svgl.app icon (dark theme variant); decorative, since the name is written beside it. */
function ModelIcon({ family }: { family: AiModelFamily }) {
  return (
    <img
      src={`/icons/ai/${AI_MODEL_FAMILIES[family].icon}.svg`}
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
  const named = namedModels(usage)
  const covered = named.reduce((sum, item) => sum + item.commits, 0) / usage.assisted
  const models = covered >= AI_MIN_MODEL_COVERAGE ? named : []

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

      {models.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {models.map((item) => (
            <li key={item.name} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-sm">
                <ModelIcon family={item.family} />
                <span lang="en" className="min-w-0 flex-1 truncate font-medium">
                  {item.name}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {percent.format(item.share)}
                </span>
              </div>
              <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-foreground/70"
                  style={{ width: `${Math.max(item.share * 100, 2)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="text-xs text-pretty text-muted-foreground">{m.ai_tools_note()}</p>
    </section>
  )
}
