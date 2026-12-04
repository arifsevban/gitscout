import { cn } from "cn"

import { SeasonStoryBigNumber as BigNumber } from "@/features/scout/components/SeasonStoryBigNumber"
import { SeasonStoryCount as Count } from "@/features/scout/components/SeasonStoryCount"
import { SeasonStoryEyebrow as Eyebrow } from "@/features/scout/components/SeasonStoryEyebrow"
import { SeasonStoryFacts as Facts } from "@/features/scout/components/SeasonStoryFacts"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { SeasonStoryUnit as Unit } from "@/features/scout/components/SeasonStoryUnit"
import { number } from "@/features/scout/helpers/player-text"
import { calendarBands, dailyCell, dailyLevels } from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import { dayMonth, monthShort } from "@/features/scout/helpers/season-story-text"
import { capitalize } from "@/features/scout/helpers/season-summary-text"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryRhythmSlideProps = {
  slide: Extract<Slide, { kind: "rhythm" }>
  report: SeasonReport
  still: boolean
  wide: boolean
}

export function SeasonStoryRhythmSlide({
  slide,
  report,
  still,
  wide
}: SeasonStoryRhythmSlideProps) {
  const { season } = report
  const plain = (value: number) => number(value)
  return (
    <Screen wide={wide}>
      <Part kind="lead">
        <Eyebrow index={0}>{m.season_story_rhythm_eyebrow()}</Eyebrow>
        <BigNumber index={1} text={plain(slide.streak)} enter="zoom">
          <Count still={still} value={slide.streak} format={plain} />
        </BigNumber>
        <Unit index={2} enter="left">
          {m.season_story_rhythm_unit()}
        </Unit>
        {slide.span ? (
          <p style={step(3)} data-enter="reveal" className="font-mono text-base text-(--ink-soft)">
            {m.season_story_rhythm_span({
              start: dayMonth(slide.span.start),
              end: dayMonth(slide.span.end)
            })}
          </p>
        ) : null}
      </Part>
      <Part kind="visual">
        {wide ? (
          <DailyCalendar daily={slide.daily} year={slide.year} />
        ) : (
          // One square a week, seven to a row: the year at a glance, large enough to fill the frame.
          <ol
            aria-label={m.season_story_rhythm_label({
              active: season.activeWeeks,
              total: season.weeks.length
            })}
            // As wide as the screen allows but never taller than the room left: seven rows of squares.
            className="mx-auto my-auto grid w-[min(100%,40cqh)] grid-cols-7 gap-2"
          >
            {season.weeks.map((week, index) => (
              <li
                key={week.start}
                style={step(index)}
                className={cn(
                  "season-story-dot aspect-square rounded-md",
                  week.count > 0 ? "bg-(--mark)" : "bg-(--track)"
                )}
              />
            ))}
          </ol>
        )}
      </Part>
      <Part kind="tail">
        <Facts index={4}>
          {slide.peakDay ? (
            <li>
              {m.season_story_rhythm_peak_day({
                date: dayMonth(slide.peakDay.date),
                count: number(slide.peakDay.count)
              })}
            </li>
          ) : null}
          <li>
            {m.season_story_rhythm_days({
              days: number(slide.activeDays),
              total: number(slide.daysCounted)
            })}
          </li>
        </Facts>
      </Part>
    </Screen>
  )
}

/**
 * Every day of the year as a square, shaded by how busy it was: three stacked bands of four months, weeks in
 * columns and Monday on top, so the squares stay large instead of running in one long strip.
 */
function DailyCalendar({ daily, year }: { daily: number[]; year: number }) {
  const levels = dailyLevels(daily)
  const bands = calendarBands(year)
  // Every band gets the widest band's columns, so a square is the same size in each.
  const columns = {
    gridTemplateColumns: `repeat(${Math.max(...bands.map((band) => band.columns))}, minmax(0, 1fr))`
  }
  return (
    <div
      role="img"
      aria-label={m.season_story_rhythm_calendar_label({ year })}
      // Never taller than the room left: three bands of seven rows, each under its month names.
      className="mx-auto my-auto flex w-[min(100%,62cqh)] flex-col gap-4"
    >
      {bands.map((band) => (
        <div key={band.firstDay} className="flex flex-col gap-1.5">
          <ol style={columns} className="grid gap-[3px] font-mono text-xs text-(--ink-soft)">
            {band.months.map(({ month, column }) => (
              <li key={month} style={{ gridColumn: `${column + 1} / span 4` }}>
                {capitalize(monthShort(month, year))}
              </li>
            ))}
          </ol>
          <ol style={columns} className="grid grid-rows-7 gap-[3px]">
            {/* Days still to come get a square too, drawn faint, so an unfinished year keeps its shape. */}
            {Array.from({ length: band.endDay - band.firstDay }, (_unused, index) => {
              const day = band.firstDay + index
              const { column, row } = dailyCell(day, year)
              return (
                <li
                  key={day}
                  data-level={day < levels.length ? levels[day] : "future"}
                  style={{
                    ...step(column),
                    gridColumn: column - band.firstColumn + 1,
                    gridRow: row + 1
                  }}
                  className="season-story-dot season-story-day aspect-square rounded-[3px]"
                />
              )
            })}
          </ol>
        </div>
      ))}
    </div>
  )
}
