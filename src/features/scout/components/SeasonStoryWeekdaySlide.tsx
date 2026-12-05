import { cn } from "cn"

import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { number } from "@/features/scout/helpers/player-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import { capitalize, weekdayName } from "@/features/scout/helpers/season-summary-text"
import * as m from "@/paraglide/messages.js"

type SeasonStoryWeekdaySlideProps = {
  slide: Extract<Slide, { kind: "weekday" }>
  wide: boolean
}

export function SeasonStoryWeekdaySlide({ slide, wide }: SeasonStoryWeekdaySlideProps) {
  const max = Math.max(1, ...slide.weekdays)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_weekday_eyebrow()}</Eyebrow>
        <p
          style={step(1)}
          data-enter="left"
          className={cn(
            "season-share-headline text-[clamp(3.5rem,19cqw,7rem)] break-words",
            // The eyebrow keeps its place on top; the day and its bars sit together in the middle.
            !wide && "mt-auto"
          )}
        >
          {capitalize(weekdayName(slide.best, "long"))}
        </p>
        <p style={step(2)} data-enter="right" className="text-xl font-semibold text-(--ink-soft)">
          {m.season_story_weekday_count({
            count: number(slide.weekdays[slide.best] ?? 0),
            day: capitalize(weekdayName(slide.best, "long"))
          })}
        </p>
      </Part>
      <Part kind="visual">
        {/* Bars lie down here, so the week reads apart from the month's columns. */}
        <ol
          aria-hidden
          data-enter="none"
          className={cn("flex flex-col gap-2.5", !wide && "mt-8 mb-auto")}
        >
          {slide.weekdays.map((count, day) => (
            <li
              key={day}
              style={step(day + 2)}
              data-enter="right"
              className="grid grid-cols-[2.75rem_1fr] items-center gap-3"
            >
              <span
                className={cn(
                  "font-mono text-sm",
                  day === slide.best ? "font-bold" : "text-(--ink-soft)"
                )}
              >
                {weekdayName(day, "short")}
              </span>
              <span className="h-[min(1.75rem,6cqh)] overflow-hidden rounded-md bg-(--track)/40">
                <span
                  style={{ ...step(day * 2), width: `${(count / max) * 100}%` }}
                  className={cn(
                    "season-story-fill-x block h-full rounded-md",
                    day === slide.best ? "bg-(--mark)" : "bg-(--track)"
                  )}
                />
              </span>
            </li>
          ))}
        </ol>
      </Part>
    </Screen>
  )
}
