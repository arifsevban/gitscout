import { ArrowUpRight, Check } from "lucide-react"
import { cn } from "cn"

import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { growthText, statShort, strengthText } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import type { StatKey } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryScoutSlideProps = {
  slide: Extract<Slide, { kind: "scout" }>
  report: SeasonReport
  own: boolean
  wide: boolean
}

/** Each note comes in this many entrance steps after the one before it (100ms a step). */
const ITEM_STEPS = 3
/** From this many notes on, the rows get tighter. */
const COMPACT_FROM = 5

/**
 * Gitscout's scout note on the year, longer than the profile's: what went well, each with its stat and the
 * figure behind it, then what to work on. The strengths come in one by one, the advice after them.
 */
export function SeasonStoryScoutSlide({ slide, report, own, wide }: SeasonStoryScoutSlideProps) {
  const { stats } = report.player
  const firstGrowth = 2 + slide.strengths.length * ITEM_STEPS
  // Five or six notes need tighter rows to fit a phone's frame.
  const compact = slide.strengths.length + slide.growth.length >= COMPACT_FROM
  return (
    <Screen wide={false} free={wide} className={wide ? "mx-auto w-[min(100%,40rem)]" : undefined}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_scout_eyebrow()}</Eyebrow>
        {slide.strengths.length > 0 ? (
          <div style={step(1)} data-enter="reveal">
            <SeasonHeadline
              as="p"
              text={
                own ? m.season_story_scout_strengths_own() : m.season_story_scout_strengths_other()
              }
              className="text-[clamp(2.25rem,12cqw,4rem)]"
            />
          </div>
        ) : null}
      </Part>
      <Part kind="visual" deep>
        <div data-enter="none" className={cn("flex flex-col gap-5", wide && "my-auto")}>
          {slide.strengths.length > 0 ? (
            <ul data-enter="none" className="flex flex-col gap-2.5">
              {slide.strengths.map((key, index) => (
                <Note
                  key={key}
                  stat={key}
                  value={stats[key].value}
                  text={strengthText(stats[key].summary)}
                  order={2 + index * ITEM_STEPS}
                  good
                  compact={compact}
                />
              ))}
            </ul>
          ) : null}
          {slide.growth.length > 0 ? (
            <div data-enter="none" className="flex flex-col gap-2.5">
              <p
                style={step(firstGrowth)}
                data-enter="left"
                className="font-mono text-sm font-semibold tracking-widest text-(--ink-soft) uppercase"
              >
                {own ? m.season_story_scout_growth_own() : m.season_story_scout_growth_other()}
              </p>
              <ul data-enter="none" className="flex flex-col gap-2.5">
                {slide.growth.map((key, index) => (
                  <Note
                    key={key}
                    stat={key}
                    value={stats[key].value}
                    text={growthText(key)}
                    order={firstGrowth + 1 + index * ITEM_STEPS}
                    good={false}
                    compact={compact}
                  />
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Part>
    </Screen>
  )
}

/** One note: its stat on the card with the score, the mark (done or to do) and the sentence. */
function Note({
  stat,
  value,
  text,
  order,
  good,
  compact
}: {
  stat: StatKey
  value: number
  text: string
  order: number
  good: boolean
  compact: boolean
}) {
  const Icon = good ? Check : ArrowUpRight
  return (
    <li
      style={step(order)}
      data-enter="left"
      className={cn(
        "flex items-center gap-3 rounded-2xl px-3.5",
        compact ? "py-2" : "py-3",
        good ? "bg-white/[0.07]" : "bg-white/[0.035]"
      )}
    >
      <span
        className={cn(
          "flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5 font-mono leading-none",
          good ? "bg-(--tier) text-black" : "bg-white/10 text-(--ink-soft)"
        )}
      >
        <span className="text-[10px] font-semibold tracking-widest">{statShort(stat)}</span>
        <span className="text-lg font-bold tabular-nums">{value}</span>
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 leading-snug text-pretty",
          compact ? "text-sm" : "text-[15px]",
          good ? "font-semibold" : "text-(--ink-soft)"
        )}
      >
        {text}
      </span>
      <Icon
        aria-hidden
        className={cn("size-5 shrink-0", good ? "text-(--accent)" : "text-(--ink-soft)")}
      />
    </li>
  )
}
