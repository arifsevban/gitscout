import { cn } from "cn"

import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/scout/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { number } from "@/features/scout/helpers/player-text"
import { careerYearLabel } from "@/features/scout/helpers/season"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import { careerTitle } from "@/features/scout/helpers/season-story-text"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryCareerSlideProps = {
  slide: Extract<Slide, { kind: "career" }>
  report: SeasonReport
  own: boolean
  wide: boolean
}

export function SeasonStoryCareerSlide({ slide, report, own, wide }: SeasonStoryCareerSlideProps) {
  const { season } = report
  const max = Math.max(1, ...slide.years.map((entry) => entry.total))
  const first = slide.years[0]
  const last = slide.years.at(-1)
  const title = careerTitle(slide, own)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_career_eyebrow()}</Eyebrow>
        <div style={step(1)} data-enter="reveal" className={cn(!wide && "mt-auto")}>
          <SeasonHeadline as="p" text={title} className="text-[clamp(2.5rem,13cqw,4.5rem)]" />
        </div>
      </Part>
      <Part kind="visual">
        <ol
          aria-label={m.season_story_career_caption({
            from: first?.year ?? season.year,
            to: last?.year ?? season.year
          })}
          // The headline and the years sit together in the middle, under the eyebrow.
          className={cn("flex h-[42cqh] shrink-0 items-end gap-1.5", wide ? "mt-auto" : "mt-8")}
        >
          {slide.years.map((entry, index) => {
            const current = entry.year === season.year
            return (
              <li key={entry.year} className="flex h-full min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex flex-1 flex-col justify-end">
                  <span
                    style={{ ...step(index * 3), height: `${(entry.total / max) * 100}%` }}
                    className={cn(
                      "season-story-bar block min-h-0.5 rounded-t-[4px]",
                      current ? "bg-(--mark)" : "bg-(--track)"
                    )}
                  />
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "text-center font-mono text-xs tabular-nums",
                    current ? "font-bold" : "text-(--ink-soft)"
                  )}
                >
                  {careerYearLabel(entry.year, last?.year ?? season.year)}
                </span>
                <span className="sr-only">
                  {entry.year}: {number(entry.total)}
                </span>
              </li>
            )
          })}
        </ol>
      </Part>
      <Part kind="tail">
        <Facts index={3} className={cn(!wide && "mb-auto")}>
          <li>
            {m.season_story_career_caption({
              from: first?.year ?? season.year,
              to: last?.year ?? season.year
            })}
          </li>
        </Facts>
      </Part>
    </Screen>
  )
}
