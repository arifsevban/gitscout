import { Fragment } from "react"
import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { CountUp } from "@/features/scout/components/CountUp"
import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonHeadline } from "@/features/scout/components/SeasonHeadline"
import { PLAYER_CARD_SIZE } from "@/features/scout/constants/card-size.constants"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import {
  LANGUAGE_COLOR_FALLBACK,
  LANGUAGE_COLORS
} from "@/features/scout/constants/language-colors.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, percent, rarityLabel } from "@/features/scout/helpers/player-text"
import { careerYearLabel } from "@/features/scout/helpers/season"
import type { SeasonFieldRank } from "@/features/scout/helpers/season-highlight"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import {
  calendarBands,
  dailyCell,
  dailyLevels,
  storyFigureSize
} from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide, SummaryFact } from "@/features/scout/helpers/season-story"
import {
  capitalize,
  monthName,
  recapTitleLines,
  summaryLabel,
  summaryValue,
  weekdayName
} from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import { turkishLocativeAdjective } from "@/features/scout/helpers/turkish-locative"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export type SeasonStoryActions = {
  /** The share button that leads the finale. */
  share: ReactNode
}

type SeasonStorySlideProps = {
  slide: Slide
  report: SeasonReport
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** The last screen's card scale, measured from the frame. */
  cardScale: number
  /** A landscape frame: the words on the left, the picture on the right. */
  wide?: boolean
  /**
   * The buttons of a live story. Without them the screen is drawn still, as a saved screen: final numbers,
   * no buttons or hints, and the season's address on the last screen.
   */
  actions?: SeasonStoryActions
}

const dayMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

/** A month's short name under its bar (Oca, Şub / Jan, Feb), at most three letters to fit 375px. */
const monthShort = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month, 1)))
    .replace(".", "")
    .slice(0, 3)

/** Staggers a child's entrance; the slide's CSS reads `--i`. */
const step = (index: number) => ({ "--i": index }) as CSSProperties

/**
 * One full-frame screen of the season story. Each screen says one thing in large type, drawn from the card
 * or the season, with a small picture of the same data under it.
 */
export function SeasonStorySlide({
  slide,
  report,
  voice,
  occasion,
  cardScale,
  wide = false,
  actions
}: SeasonStorySlideProps) {
  const still = !actions
  const own = voice === "own"
  const { card, season } = report
  const plain = (value: number) => number(value)

  switch (slide.kind) {
    case "open":
      return (
        <Screen wide={wide}>
          <Outline year={season.year} />
          <Part kind="lead" alone>
            <Eyebrow index={0}>{m.season_story_open_eyebrow({ year: season.year })}</Eyebrow>
            <div style={step(1)}>
              <SeasonHeadline
                as="p"
                text={
                  own
                    ? m.season_story_open_title_own({ year: season.year })
                    : m.season_story_open_title_other({ name: card.name, year: season.year })
                }
                className="text-[clamp(2.75rem,15cqw,5rem)]"
              />
            </div>
            <p style={step(2)} className="max-w-[28ch] text-lg text-pretty text-(--ink-soft)">
              {own ? m.season_story_open_text_own() : m.season_story_open_text_other()}
            </p>
            <div style={step(3)} className="mt-auto flex items-center gap-3">
              <img
                src={avatarSrc(card.avatarUrl, 112)}
                alt=""
                width={56}
                height={56}
                className="size-14 rounded-full bg-white/10 ring-2 ring-(--tier)"
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-lg font-bold">{card.name}</span>
                <span className="truncate font-mono text-sm text-(--ink-soft)">
                  @{card.login} · {card.position}
                </span>
              </div>
            </div>
            {/* Phones only: a mouse has the arrows beside the frame. */}
            {still ? null : (
              <p style={step(4)} className="season-story-hint font-mono text-sm text-(--ink-soft)">
                {m.season_story_hint()}
              </p>
            )}
          </Part>
        </Screen>
      )

    case "volume": {
      const max = Math.max(1, ...slide.weeks.map((week) => week.count))
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_volume_eyebrow({ year: season.year })}</Eyebrow>
            <BigNumber index={1} text={plain(slide.contributions)}>
              <Count still={still} value={slide.contributions} format={plain} />
            </BigNumber>
            <Unit index={2}>{m.season_story_volume_unit()}</Unit>
          </Part>
          <Part kind="visual">
            {/* The chart takes the room left under the number, so the tallest week reaches up to it. */}
            <div aria-hidden className="mt-6 flex min-h-[30cqh] flex-1 items-end gap-px">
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

    case "month": {
      const max = Math.max(1, ...slide.monthly)
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_month_eyebrow()}</Eyebrow>
            <p
              style={step(1)}
              className="season-share-headline text-[clamp(3.5rem,20cqw,7rem)] break-words"
            >
              {capitalize(monthName(slide.best, season.year))}
            </p>
            <p style={step(2)} className="text-xl font-semibold text-(--ink-soft)">
              {m.season_story_month_count({
                count: number(slide.monthly[slide.best] ?? 0),
                month: capitalize(monthName(slide.best, season.year))
              })}
            </p>
          </Part>
          <Part kind="visual">
            <ol aria-hidden className="mt-auto flex min-h-[36cqh] flex-1 items-end gap-1.5">
              {slide.monthly.map((count, month) => (
                <li key={month} className="flex h-full min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex flex-1 flex-col justify-end">
                    <span
                      style={{ ...step(month * 2), height: `${(count / max) * 100}%` }}
                      className={cn(
                        "season-story-bar block min-h-0.5 rounded-t-[4px]",
                        month === slide.best ? "bg-(--mark)" : "bg-(--track)"
                      )}
                    />
                  </span>
                  <span
                    className={cn(
                      "truncate text-center font-mono text-[10px]",
                      month === slide.best ? "font-bold" : "text-(--ink-soft)"
                    )}
                  >
                    {monthShort(month, season.year)}
                  </span>
                </li>
              ))}
            </ol>
          </Part>
        </Screen>
      )
    }

    case "weekday": {
      const max = Math.max(1, ...slide.weekdays)
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_weekday_eyebrow()}</Eyebrow>
            <p
              style={step(1)}
              className="season-share-headline text-[clamp(3.5rem,19cqw,7rem)] break-words"
            >
              {capitalize(weekdayName(slide.best, "long"))}
            </p>
            <p style={step(2)} className="text-xl font-semibold text-(--ink-soft)">
              {m.season_story_weekday_count({
                count: number(slide.weekdays[slide.best] ?? 0),
                day: capitalize(weekdayName(slide.best, "long"))
              })}
            </p>
          </Part>
          <Part kind="visual">
            {/* Bars lie down here, so the week reads apart from the month's columns. */}
            <ol aria-hidden className={cn("flex flex-col gap-2.5", !wide && "mt-auto")}>
              {slide.weekdays.map((count, day) => (
                <li key={day} className="grid grid-cols-[2.75rem_1fr] items-center gap-3">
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

    case "rhythm":
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_rhythm_eyebrow()}</Eyebrow>
            <BigNumber index={1} text={plain(slide.streak)}>
              <Count still={still} value={slide.streak} format={plain} />
            </BigNumber>
            <Unit index={2}>{m.season_story_rhythm_unit()}</Unit>
            {slide.span ? (
              <p style={step(3)} className="font-mono text-base text-(--ink-soft)">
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

    case "career": {
      const max = Math.max(1, ...slide.years.map((entry) => entry.total))
      const first = slide.years[0]
      const last = slide.years.at(-1)
      const title = careerTitle(slide, own)
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_career_eyebrow()}</Eyebrow>
            <div style={step(1)}>
              <SeasonHeadline as="p" text={title} className="text-[clamp(2.5rem,13cqw,4.5rem)]" />
            </div>
          </Part>
          <Part kind="visual">
            <ol
              aria-label={m.season_story_career_caption({
                from: first?.year ?? season.year,
                to: last?.year ?? season.year
              })}
              className="mt-auto flex h-[48cqh] shrink-0 items-end gap-1.5"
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
            <Facts index={3}>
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

    case "languages":
      // A list reads best as one column; a landscape screen keeps it narrow and centred instead of split.
      return (
        <Screen
          wide={false}
          className={wide ? "mx-auto w-[min(100%,44rem)] justify-center" : undefined}
        >
          <Part kind="lead">
            <Eyebrow index={0}>
              {own
                ? m.season_story_languages_eyebrow_own()
                : m.season_story_languages_eyebrow_other()}
            </Eyebrow>
          </Part>
          <Part kind="visual">
            {/*
            The top language large right under the heading, the others close beneath it. One or two
            languages would leave the lower half empty, so a short list sits in the middle instead.
          */}
            <div
              className={cn(
                "flex flex-col",
                slide.languages.length <= 2 && "flex-1 justify-center pb-[12cqh]"
              )}
            >
              <ol className="mt-[4cqh] flex flex-col gap-6">
                {slide.languages.map((language, index) => {
                  const share = Math.round(language.share * 100)
                  const color = LANGUAGE_COLORS[language.name] ?? LANGUAGE_COLOR_FALLBACK
                  const top = index === 0
                  return (
                    <li key={language.name} style={step(index + 1)} className="flex flex-col gap-3">
                      <span
                        className={cn(
                          "season-share-headline flex min-w-0 items-center gap-3",
                          top ? "text-[clamp(3rem,17cqw,6rem)]" : "text-[clamp(1.75rem,9cqw,3rem)]"
                        )}
                      >
                        <LanguageIcon
                          name={language.name}
                          loading="eager"
                          className="size-[0.75em]"
                        />
                        <span className="truncate">{language.name}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex-1 overflow-hidden rounded-full bg-(--track)",
                            top ? "h-7" : "h-5"
                          )}
                        >
                          <span
                            style={{
                              ...step(index * 4),
                              width: `${share}%`,
                              backgroundColor: color
                            }}
                            className="season-story-fill-x block h-full rounded-full"
                          />
                        </span>
                        <span
                          className={cn(
                            "season-share-headline shrink-0 tabular-nums",
                            top
                              ? "text-[clamp(1.75rem,8cqw,2.75rem)]"
                              : "text-[clamp(1.25rem,6cqw,2rem)]"
                          )}
                        >
                          {percent(share)}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ol>
              <Facts index={slide.languages.length + 1}>
                <li className="mt-6">{m.season_story_languages_caption()}</li>
              </Facts>
            </div>
          </Part>
        </Screen>
      )

    case "place": {
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>
              {report.final ? m.season_story_place_eyebrow_final() : m.season_story_place_eyebrow()}
            </Eyebrow>
          </Part>
          <Part kind="visual">
            <div style={step(1)} className="my-auto flex flex-col gap-6">
              {slide.country ? (
                // Eager: screens are captured while off screen, where a lazy flag may never load.
                <FlagImage
                  src={COUNTRY_FLAG_URLS[slide.country]}
                  loading="eager"
                  className="inline-block size-auto h-[min(4.5rem,18cqw)] max-w-none shrink-0 self-start rounded-md"
                />
              ) : null}
              <BigNumber index={1} text={`#${plain(slide.rank)}`}>
                <Count still={still} value={slide.rank} format={(value) => `#${plain(value)}`} />
              </BigNumber>
            </div>
          </Part>
          <Part kind="tail">
            <p style={step(2)} className="max-w-[20ch] text-2xl font-bold text-balance">
              {fieldPlaceText(slide)}
            </p>
            {slide.language ? (
              <p
                style={step(3)}
                className="flex items-center gap-2 text-lg font-semibold text-(--ink-soft)"
              >
                <LanguageIcon name={slide.language.name} className="size-5" />
                {m.season_story_place_language({
                  rank: number(slide.language.rank),
                  language: slide.language.name
                })}
              </p>
            ) : null}
          </Part>
        </Screen>
      )
    }

    case "rival": {
      const lang = getLangParam()
      const { rival } = slide
      return (
        <Screen wide={wide}>
          <Part kind="lead">
            <Eyebrow index={0}>{m.season_story_rival_eyebrow()}</Eyebrow>
            <div style={step(1)}>
              <SeasonHeadline
                as="p"
                text={
                  slide.local
                    ? own
                      ? m.season_story_rival_title_local_own()
                      : m.season_story_rival_title_local_other()
                    : own
                      ? m.season_story_rival_title_own()
                      : m.season_story_rival_title_other()
                }
                className="text-[clamp(2.5rem,13cqw,4.5rem)]"
              />
            </div>
          </Part>
          <Part kind="visual">
            <div
              style={step(2)}
              className={cn("grid grid-cols-[1fr_auto_1fr] items-start gap-3", !wide && "my-auto")}
            >
              <Face name={card.name} avatar={card.avatarUrl} ovr={card.ovr} rarity={card.rarity} />
              <Swords aria-hidden className="mt-[min(3.5rem,13cqw)] size-7 text-(--ink-soft)" />
              <Face
                name={rival.name}
                avatar={rival.avatarUrl}
                ovr={rival.ovr}
                rarity={rival.rarity}
              />
            </div>
            {/* Under the two faces, the way into the duel between them. */}
            {still ? null : (
              <Link
                style={step(3)}
                to="/{-$lang}/vs/$left/$right"
                params={{ lang, left: card.login, right: rival.login }}
                className={cn(
                  "season-story-action inline-flex h-12 w-fit items-center gap-2 self-center rounded-full bg-white px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-(--accent)/60",
                  wide && "mt-6"
                )}
              >
                <Swords aria-hidden className="size-4" />
                {m.season_rival_duel()}
              </Link>
            )}
          </Part>
        </Screen>
      )
    }

    case "finale": {
      // The recap in one picture, the one people share most: the card at its centre, the year's lines
      // under it in plain type, the address at the foot when saved. On a landscape frame the card sits on
      // the left, as in the recap's link preview.
      // Watching on a phone, the story's own top bar already says whose year it is, so the title gives
      // its room to the card; a saved image and the landscape screen keep it.
      const titled = wide || !actions
      return (
        <Screen
          wide={wide}
          flipped
          className={wide ? undefined : cn("items-center text-center", titled ? "gap-3" : "gap-6")}
        >
          {titled ? (
            <Part kind="lead">
              <div
                style={step(0)}
                className={cn("flex flex-col gap-1", wide ? "items-start" : "items-center")}
              >
                <p className="font-mono text-sm font-semibold text-(--mark)">
                  {rarityLabel(card.rarity)} · {card.ovr}
                </p>
                {own ? (
                  <p className="season-share-headline line-clamp-2 text-[clamp(1.75rem,9cqw,2.75rem)] text-balance">
                    {m.season_heading_own({ year: season.year })}
                  </p>
                ) : (
                  // Beside the card the title follows the link preview: one line where it fits. Upright,
                  // name and year always take lines of their own. Either way the separator never opens a line.
                  <p className="season-share-headline flex max-w-full flex-col text-[clamp(1.75rem,9cqw,2.75rem)]">
                    {(wide
                      ? recapTitleLines(card.name, season.year)
                      : [card.name, m.season_summary_year({ year: season.year })]
                    ).map((line) => (
                      <span key={line} className="truncate">
                        {line}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </Part>
          ) : null}
          <Part kind="visual" className="items-center">
            <ScaledCard
              index={1}
              scale={cardScale}
              card={<PlayerCard player={card} occasion={occasion ?? undefined} />}
            />
          </Part>
          <Part kind="tail">
            {slide.facts.length > 0 ? (
              <dl
                style={step(2)}
                // Upright: held to a reading width and centred, so the columns don't drift to the edges.
                // Beside the card: aligned with the title, as in the link preview.
                className={cn(
                  "grid w-full grid-cols-2 gap-y-5",
                  wide
                    ? "max-w-[34rem] gap-x-8 text-start"
                    : "mx-auto max-w-[25rem] gap-x-6 text-center"
                )}
              >
                {slide.facts.map((fact) => (
                  <Fragment key={fact.kind}>
                    <div
                      className={cn(
                        "flex min-w-0 flex-col gap-0.5",
                        wide ? "items-start" : "items-center"
                      )}
                    >
                      <dt className="truncate font-mono text-xs text-(--ink-soft)">
                        {summaryLabel(fact)}
                      </dt>
                      <dd
                        className={cn(
                          "season-share-headline flex min-w-0 items-center gap-2 text-[clamp(1.125rem,5.5cqw,1.5rem)]",
                          !wide && "justify-center"
                        )}
                      >
                        {fact.kind === "repos" ? (
                          // Most worked on first; the order is the ranking, so no share is shown.
                          <ol className="flex min-w-0 flex-col font-mono text-[0.6em] leading-snug font-semibold">
                            {fact.names.map((name) => (
                              <li key={name} className="truncate">
                                {name}
                              </li>
                            ))}
                          </ol>
                        ) : fact.kind === "languages" ? (
                          // Logos only, the names would not fit; each says its name to screen readers and on hover.
                          // A language without a logo shows its initial.
                          <span className="flex items-center gap-2">
                            {fact.names.map((name) => (
                              <span key={name} role="img" aria-label={name} title={name}>
                                <LanguageIcon
                                  name={name}
                                  loading="eager"
                                  className="size-[1.1em] text-[0.7em]"
                                />
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="truncate">{summaryValue(fact, season.year)}</span>
                        )}
                        <SummaryFlag fact={fact} />
                      </dd>
                    </div>
                    {fact.kind === "contributions" ? (
                      // The year's shape beside its count, filling the second column. Exactly as tall as the
                      // count, so this row keeps the same gap as the others.
                      <div className="relative self-stretch">
                        <SummarySparkline weeks={fact.weeks} />
                      </div>
                    ) : null}
                  </Fragment>
                ))}
              </dl>
            ) : null}
            {actions ? (
              // Full width under the thumb on a phone; beside the card it keeps to its label, under the text.
              <div
                style={step(3)}
                className={cn("season-story-action mt-auto grid gap-2", wide ? "w-56" : "w-full")}
              >
                {actions.share}
              </div>
            ) : (
              <p
                style={step(3)}
                className="mt-auto flex items-center gap-2 font-mono text-base font-bold text-(--accent)"
              >
                <img src="/logo.svg" alt="" width={20} height={20} className="size-5" />
                {seasonAddress(card.login)}
              </p>
            )}
          </Part>
        </Screen>
      )
    }
  }
}

const SPARK_WIDTH = 160
const SPARK_HEIGHT = 56

/** The year's weekly contributions as the leaderboard's trend line, as wide as a summary column. */
function SummarySparkline({ weeks }: { weeks: readonly number[] }) {
  const paths = sparklinePaths(weeks, { width: SPARK_WIDTH, height: SPARK_HEIGHT })
  if (!paths) return null
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
    >
      <path d={paths.area} className="fill-(--accent)/20" />
      <path
        d={paths.line}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The country of a field place, as a small flag beside the number. */
function SummaryFlag({ fact }: { fact: SummaryFact }) {
  if (fact.kind !== "place" || !fact.country) return null
  return (
    <FlagImage
      src={COUNTRY_FLAG_URLS[fact.country]}
      loading="eager"
      className="inline-block size-auto h-[0.8em] max-w-none shrink-0 rounded-[3px]"
    />
  )
}

/** Where a field place is counted: among the field's developers in the country, or on Gitscout. */
function fieldPlaceText(slide: Pick<SeasonFieldRank, "total" | "position" | "country">): string {
  return slide.country
    ? m.season_story_place_country({
        total: number(slide.total),
        position: slide.position,
        country: countryName(slide.country),
        // Turkish puts the country into the locative ("Türkiye'deki"); English uses it as is.
        countryIn: turkishLocativeAdjective(countryName(slide.country))
      })
    : m.season_story_place_world({ total: number(slide.total), position: slide.position })
}

/** A record first, then growth, then simply which year on GitHub this is. */
function careerTitle(slide: Extract<Slide, { kind: "career" }>, own: boolean): string {
  if (slide.record) {
    return own ? m.season_story_career_record_own() : m.season_story_career_record_other()
  }
  return slide.growth !== null && slide.growth > 0
    ? m.season_story_career_up({ pct: slide.growth })
    : m.season_story_career_nth({ nth: slide.nth })
}

/** The accent marks and line breaks of a display message, removed for a sentence read aloud. */
const plainText = (text: string) => text.replaceAll("*", "").replaceAll("\n", " ")

/** One sentence that says what a screen shows, for the story's screen-reader announcement. */
export function seasonStorySlideTitle(
  slide: Slide,
  report: SeasonReport,
  voice: "own" | "other"
): string {
  const own = voice === "own"
  const { card, season } = report
  switch (slide.kind) {
    case "open":
      return plainText(
        own
          ? m.season_story_open_title_own({ year: season.year })
          : m.season_story_open_title_other({ name: card.name, year: season.year })
      )
    case "volume":
      return `${number(slide.contributions)} ${m.season_story_volume_unit()}`
    case "rhythm":
      return `${m.season_story_rhythm_eyebrow()}: ${number(slide.streak)} ${m.season_story_rhythm_unit()}`
    case "career":
      return plainText(careerTitle(slide, own))
    case "month":
      return m.season_story_month_count({
        count: number(slide.monthly[slide.best] ?? 0),
        month: capitalize(monthName(slide.best, season.year))
      })
    case "weekday":
      return m.season_story_weekday_count({
        count: number(slide.weekdays[slide.best] ?? 0),
        day: capitalize(weekdayName(slide.best, "long"))
      })
    case "languages":
      return slide.languages
        .map((language) => `${language.name} ${percent(Math.round(language.share * 100))}`)
        .join(", ")
    case "place":
      return `#${number(slide.rank)} ${fieldPlaceText(slide)}`
    case "rival":
      return `${m.season_story_rival_eyebrow()}: ${slide.rival.name}`
    case "finale":
      return [
        own
          ? m.season_heading_own({ year: season.year })
          : m.season_story_summary_other({ name: card.name, year: season.year }),
        ...slide.facts.map((fact) => {
          const where =
            fact.kind === "place" && fact.country ? ` (${countryName(fact.country)})` : ""
          return `${summaryLabel(fact)}: ${summaryValue(fact, season.year)}${where}`
        })
      ].join(". ")
  }
}

function Screen({
  children,
  className,
  wide,
  flipped
}: {
  children: ReactNode
  className?: string
  wide: boolean
  /** On a landscape frame the visual takes the left and the words the right. */
  flipped?: boolean
}) {
  return (
    <div
      data-wide={wide || undefined}
      data-flipped={flipped || undefined}
      className={cn("season-story-screen relative flex h-full flex-col gap-4", className)}
    >
      {children}
    </div>
  )
}

/**
 * A part of a screen. On a portrait frame it steps aside and its children sit in the screen's one column,
 * in the order written; on a landscape frame the lead and the tail stack on the left, the visual fills the
 * right. A lead `alone` takes the whole width.
 */
function Part({
  children,
  kind,
  alone,
  className
}: {
  children: ReactNode
  kind: "lead" | "visual" | "tail"
  alone?: boolean
  className?: string
}) {
  return (
    <div
      data-part={kind}
      data-alone={alone || undefined}
      className={cn("season-story-part", className)}
    >
      {children}
    </div>
  )
}

function Eyebrow({ children, index }: { children: ReactNode; index: number }) {
  return (
    <p style={step(index)} className="font-mono text-base font-semibold text-(--mark)">
      {children}
    </p>
  )
}

/** As large as the frame allows: a short number fills the width, a long one shrinks to fit. */
function BigNumber({
  children,
  index,
  text,
  className
}: {
  children: ReactNode
  index: number
  /** The number as printed, which sets its size. */
  text: string
  className?: string
}) {
  return (
    <p
      style={{ ...step(index), fontSize: `min(${storyFigureSize(text)}cqw, 15rem)` }}
      className={cn("season-share-headline -mb-2 whitespace-nowrap tabular-nums", className)}
    >
      {children}
    </p>
  )
}

/** A number counting up for the eye; screen readers get only its final value. */
function Count({
  value,
  format,
  still
}: {
  value: number
  format: (value: number) => string
  /** A saved screen shows the final number at once. */
  still: boolean
}) {
  if (still) return format(value)
  return (
    <>
      <span aria-hidden>
        <CountUp value={value} format={format} delay={250} />
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}

/** The real card, scaled as a whole so it stays exactly the card people download. */
function ScaledCard({ card, scale, index }: { card: ReactNode; scale: number; index: number }) {
  return (
    <div
      style={{
        ...step(index),
        width: PLAYER_CARD_SIZE.width * scale,
        height: PLAYER_CARD_SIZE.height * scale
      }}
      className="season-share-card relative my-auto shrink-0"
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        {card}
      </div>
    </div>
  )
}

function Unit({ children, index }: { children: ReactNode; index: number }) {
  return (
    <p style={step(index)} className="season-share-headline text-[clamp(1.75rem,9cqw,3rem)]">
      {children}
    </p>
  )
}

function Facts({ children, index }: { children: ReactNode; index: number }) {
  return (
    <ul style={step(index)} className="flex flex-col gap-1 text-[17px] text-(--ink-soft)">
      {children}
    </ul>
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

/** The season's year as a large outline behind the screen, as on the share images. */
function Outline({ year }: { year: number }) {
  return (
    // Its own clipped layer, so the turned year never makes the screen taller than the frame.
    <span
      aria-hidden
      className="season-story-outline-layer pointer-events-none absolute inset-0 overflow-hidden"
    >
      <span className="season-story-outline">{year}</span>
    </span>
  )
}

function Face({
  name,
  avatar,
  ovr,
  rarity
}: {
  name: string
  avatar: string
  ovr: number
  rarity: SeasonReport["card"]["rarity"]
}) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <img
        src={avatarSrc(avatar, 288)}
        alt=""
        width={144}
        height={144}
        className="size-[min(8.5rem,32cqw)] rounded-full bg-white/10 ring-2 ring-(--tier)"
      />
      <span className="line-clamp-2 w-full text-lg leading-tight font-bold text-balance break-words">
        {name}
      </span>
      <RarityChip ovr={ovr} rarity={rarity} />
    </div>
  )
}
