import { cn } from "cn"

import { SeasonStoryBigNumber as BigNumber } from "@/features/scout/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/scout/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/scout/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { SeasonStoryUnit as Unit } from "@/features/scout/components/SeasonStoryUnit"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import { dayMonth } from "@/features/scout/helpers/season-story-text"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryVolumeSlideProps = {
  slide: Extract<Slide, { kind: "volume" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryVolumeSlide({
  slide,
  report,
  still,
  wide
}: SeasonStoryVolumeSlideProps) {
  const { season } = report
  const plain = (value: number) => number(value)
  const max = Math.max(1, ...slide.weeks.map((week) => week.count))
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_volume_eyebrow({ year: season.year })}</Eyebrow>
        <BigNumber index={1} text={plain(slide.contributions)} enter="flip">
          <Count still={still} value={slide.contributions} format={plain} />
        </BigNumber>
        <Unit index={2}>{m.season_story_volume_unit()}</Unit>
        {slide.growth === null ? null : <Growth pct={slide.growth} year={season.year - 1} />}
      </Part>
      <Part kind="visual">
        {/* The chart fills the visual band, so the tallest week reaches its top. */}
        <div aria-hidden className="flex min-h-0 flex-1 items-end gap-px">
          {slide.weeks.map((week, index) => (
            <span
              key={week.start}
              style={{ ...step(index), height: `${(week.count / max) * 100}%` }}
              className={cn(
                "season-story-bar min-h-0.5 flex-1 rounded-t-[2px]",
                week.start === slide.peak?.start ? "bg-(--mark)" : "bg-(--track)"
              )}
            />
          ))}
        </div>
      </Part>
      <Part kind="tail">
        <Facts index={3}>
          {slide.peak ? (
            <li>
              {m.season_story_volume_peak({
                date: dayMonth(slide.peak.start),
                count: number(slide.peak.count)
              })}
            </li>
          ) : null}
          <li>
            {m.season_story_volume_weeks({
              weeks: slide.activeWeeks,
              total: slide.weeks.length
            })}
          </li>
        </Facts>
      </Part>
    </Screen>
  )
}

/** Last year's comparison, shown once the weekly chart has finished growing. */
function Growth({ pct, year }: { pct: number; year: number }) {
  const up = pct >= 0
  return (
    <p className="season-story-after-chart flex items-center gap-2 self-start rounded-full bg-(--ink) py-1.5 pr-3.5 pl-2.5 font-mono text-[15px] font-bold text-(--screen,var(--tier))">
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {up
        ? m.season_story_volume_growth_up({ pct: number(pct), year })
        : m.season_story_volume_growth_down({ pct: number(-pct), year })}
    </p>
  )
}
