import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Download, Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { CountUp } from "@/features/scout/components/CountUp"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonHeadline, seasonHeadlineText } from "@/features/scout/components/SeasonHeadline"
import { PLAYER_CARD_SIZE } from "@/features/scout/constants/card-size.constants"
import { COUNTRY_FLAGS } from "@/features/scout/constants/country-flag.constants"
import {
  LANGUAGE_COLOR_FALLBACK,
  LANGUAGE_COLORS
} from "@/features/scout/constants/language-colors.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, percent, rarityLabel, titleText } from "@/features/scout/helpers/player-text"
import { careerYearLabel } from "@/features/scout/helpers/season"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import { storyFigureSize } from "@/features/scout/helpers/season-story"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export type SeasonStoryActions = {
  onSaveStory: () => void
  storyBusy: boolean
  /** The last story image download failed; the finale says so. */
  storyFailed: boolean
  /** Closes the story and opens the folded report on the page. */
  onOpenReport: () => void
  /** The video download, when the browser can record one; it leads the finale. */
  video?: ReactNode
}

type SeasonStorySlideProps = {
  slide: Slide
  report: SeasonReport
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** The last screen's card scale, measured from the frame. */
  cardScale: number
  /**
   * The buttons of a live story. Without them the screen is drawn still, as a video frame: final numbers,
   * no buttons or hints, and the season's address on the last screen.
   */
  actions?: SeasonStoryActions
}

const dayMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

/** The finale's buttons, drawn for the story's own colours rather than the site theme. */
export const PRIMARY_ACTION =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--accent) px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60"
const SECONDARY_ACTION =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/12 px-3 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60"

const monthName = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month, 1))
  )

/** One letter a month, under the month bars. */
const monthInitial = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "narrow", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month, 1))
  )

/** A weekday's name, Monday first (0); 5 January 2026 was a Monday. */
const weekdayName = (day: number, width: "long" | "short") =>
  new Intl.DateTimeFormat(getLocale(), { weekday: width, timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 0, 5 + day))
  )

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase(getLocale()) + text.slice(1)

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
  actions
}: SeasonStorySlideProps) {
  const still = !actions
  const own = voice === "own"
  const { card, season } = report
  const plain = (value: number) => number(value)

  switch (slide.kind) {
    case "open":
      return (
        <Screen>
          <Outline year={season.year} />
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
        </Screen>
      )

    case "volume": {
      const max = Math.max(1, ...slide.weeks.map((week) => week.count))
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_volume_eyebrow({ year: season.year })}</Eyebrow>
          <BigNumber index={1} text={plain(slide.contributions)}>
            <Count still={still} value={slide.contributions} format={plain} />
          </BigNumber>
          <Unit index={2}>{m.season_story_volume_unit()}</Unit>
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
        </Screen>
      )
    }

    case "month": {
      const max = Math.max(1, ...slide.monthly)
      return (
        <Screen>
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
                    "text-center font-mono text-[11px] uppercase",
                    month === slide.best ? "font-bold" : "text-(--ink-soft)"
                  )}
                >
                  {monthInitial(month, season.year)}
                </span>
              </li>
            ))}
          </ol>
        </Screen>
      )
    }

    case "weekday": {
      const max = Math.max(1, ...slide.weekdays)
      return (
        <Screen>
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
          <ol aria-hidden className="mt-auto flex min-h-[36cqh] flex-1 items-end gap-2.5">
            {slide.weekdays.map((count, day) => (
              <li key={day} className="flex h-full min-w-0 flex-1 flex-col gap-2">
                <span className="flex flex-1 flex-col justify-end">
                  <span
                    style={{ ...step(day * 3), height: `${(count / max) * 100}%` }}
                    className={cn(
                      "season-story-bar block min-h-0.5 rounded-t-md",
                      day === slide.best ? "bg-(--mark)" : "bg-(--track)"
                    )}
                  />
                </span>
                <span
                  className={cn(
                    "text-center font-mono text-xs",
                    day === slide.best ? "font-bold" : "text-(--ink-soft)"
                  )}
                >
                  {weekdayName(day, "short")}
                </span>
              </li>
            ))}
          </ol>
        </Screen>
      )
    }

    case "rhythm":
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_rhythm_eyebrow()}</Eyebrow>
          <BigNumber index={1} text={plain(slide.streak)}>
            <Count still={still} value={slide.streak} format={plain} />
          </BigNumber>
          <Unit index={2}>{m.season_story_rhythm_unit()}</Unit>
          {/* One square a week, eight to a row: the year at a glance, large enough to fill the frame. */}
          <ol
            aria-label={m.season_story_rhythm_label({
              active: season.activeWeeks,
              total: season.weeks.length
            })}
            className="my-auto grid grid-cols-8 gap-2"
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
          <Facts index={3}>
            <li>
              {m.season_story_rhythm_days({
                days: number(slide.activeDays),
                total: number(slide.daysCounted)
              })}
            </li>
          </Facts>
        </Screen>
      )

    case "career": {
      const max = Math.max(1, ...slide.years.map((entry) => entry.total))
      const first = slide.years[0]
      const last = slide.years.at(-1)
      const title = careerTitle(slide, own)
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_career_eyebrow()}</Eyebrow>
          <div style={step(1)}>
            <SeasonHeadline as="p" text={title} className="text-[clamp(2.5rem,13cqw,4.5rem)]" />
          </div>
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
          <Facts index={3}>
            <li>
              {m.season_story_career_caption({
                from: first?.year ?? season.year,
                to: last?.year ?? season.year
              })}
            </li>
          </Facts>
        </Screen>
      )
    }

    case "languages":
      return (
        <Screen>
          <Eyebrow index={0}>
            {own
              ? m.season_story_languages_eyebrow_own()
              : m.season_story_languages_eyebrow_other()}
          </Eyebrow>
          <ol className="my-auto flex flex-col gap-7">
            {slide.languages.map((language, index) => {
              const share = Math.round(language.share * 100)
              const color = LANGUAGE_COLORS[language.name] ?? LANGUAGE_COLOR_FALLBACK
              return (
                <li key={language.name} style={step(index + 1)} className="flex flex-col gap-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(
                        "season-share-headline flex min-w-0 items-center gap-3",
                        index === 0
                          ? "text-[clamp(2.5rem,13cqw,4.5rem)]"
                          : "text-[clamp(1.75rem,8cqw,2.75rem)]"
                      )}
                    >
                      <LanguageIcon
                        name={language.name}
                        className={index === 0 ? "size-[0.8em]" : "size-[0.75em]"}
                      />
                      <span className="truncate">{language.name}</span>
                    </span>
                    <span className="season-share-headline shrink-0 text-[clamp(1.5rem,7cqw,2.5rem)] tabular-nums">
                      {percent(share)}
                    </span>
                  </div>
                  <span className="h-3 overflow-hidden rounded-full bg-(--track)">
                    <span
                      style={{ ...step(index * 4), width: `${share}%`, backgroundColor: color }}
                      className="season-story-fill-x block h-full rounded-full"
                    />
                  </span>
                </li>
              )
            })}
          </ol>
          <Facts index={5}>
            <li>{m.season_story_languages_caption()}</li>
          </Facts>
        </Screen>
      )

    case "languageRank":
      return (
        <Screen>
          <Eyebrow index={0}>
            {m.season_story_language_rank_eyebrow({ language: slide.language })}
          </Eyebrow>
          <div style={step(1)} className="my-auto flex flex-col gap-6">
            <LanguageIcon name={slide.language} className="size-[min(4.5rem,18cqw)] self-start" />
            <BigNumber index={1} text={`#${plain(slide.rank)}`}>
              <Count still={still} value={slide.rank} format={(value) => `#${plain(value)}`} />
            </BigNumber>
          </div>
          <p style={step(2)} className="max-w-[20ch] text-2xl font-bold text-balance">
            {m.season_story_language_rank_caption({
              total: number(slide.total),
              language: slide.language
            })}
          </p>
        </Screen>
      )

    case "place": {
      const Flag = slide.country ? COUNTRY_FLAGS[slide.country] : undefined
      return (
        <Screen>
          <Eyebrow index={0}>
            {report.final ? m.season_story_place_eyebrow_final() : m.season_story_place_eyebrow()}
          </Eyebrow>
          <div style={step(1)} className="my-auto flex flex-col gap-6">
            {Flag ? (
              <Flag
                aria-hidden
                className="inline-block size-auto h-[min(4.5rem,18cqw)] shrink-0 self-start rounded-md"
              />
            ) : null}
            <BigNumber index={1} text={`#${plain(slide.rank)}`}>
              <Count still={still} value={slide.rank} format={(value) => `#${plain(value)}`} />
            </BigNumber>
          </div>
          <p style={step(2)} className="max-w-[18ch] text-2xl font-bold text-balance">
            {slide.country
              ? m.season_story_place_country({
                  total: number(slide.total),
                  country: countryName(slide.country)
                })
              : m.season_story_place_world({ total: number(slide.total) })}
          </p>
          <div style={step(3)} className="flex items-center gap-3">
            <RarityChip ovr={card.ovr} rarity={card.rarity} />
            <span className="truncate text-base text-(--ink-soft)">
              {card.name} · {titleText(card.title)}
            </span>
          </div>
        </Screen>
      )
    }

    case "rival": {
      const lang = getLangParam()
      const { rival } = slide
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_rival_eyebrow()}</Eyebrow>
          <div style={step(1)}>
            <SeasonHeadline
              as="p"
              text={own ? m.season_story_rival_title_own() : m.season_story_rival_title_other()}
              className="text-[clamp(2.5rem,13cqw,4.5rem)]"
            />
          </div>
          <div style={step(2)} className="my-auto grid grid-cols-[1fr_auto_1fr] items-start gap-3">
            <Face name={card.name} avatar={card.avatarUrl} ovr={card.ovr} rarity={card.rarity} />
            <Swords aria-hidden className="mt-[min(3.5rem,13cqw)] size-7 text-(--ink-soft)" />
            <Face
              name={rival.name}
              avatar={rival.avatarUrl}
              ovr={rival.ovr}
              rarity={rival.rarity}
            />
          </div>
          {still ? null : (
            <Link
              style={step(3)}
              to="/{-$lang}/vs/$left/$right"
              params={{ lang, left: card.login, right: rival.login }}
              className="season-story-action inline-flex h-12 w-fit items-center gap-2 self-center rounded-full bg-white px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-(--accent)/60"
            >
              <Swords aria-hidden className="size-4" />
              {m.season_rival_duel()}
            </Link>
          )}
        </Screen>
      )
    }

    case "finale": {
      return (
        <Screen className="items-center text-center">
          <Outline year={season.year} />
          <div style={step(0)}>
            <SeasonHeadline
              as="p"
              text={
                own
                  ? seasonHeadlineText(slide.headline)
                  : m.season_story_finale_other({ name: card.name, year: season.year })
              }
              className="text-[clamp(2rem,10cqw,3.25rem)]"
            />
          </div>
          <p
            style={step(1)}
            className="flex items-center gap-2 text-lg font-semibold text-(--ink-soft)"
          >
            <RarityChip ovr={card.ovr} rarity={card.rarity} />
            {rarityLabel(card.rarity)} · {card.ovr}
          </p>
          <ScaledCard
            index={2}
            scale={cardScale}
            card={<PlayerCard player={card} occasion={occasion ?? undefined} />}
          />
          {actions ? (
            <div style={step(3)} className="season-story-action flex w-full flex-col gap-2">
              {actions.video ?? (
                <button
                  type="button"
                  onClick={actions.onSaveStory}
                  disabled={actions.storyBusy}
                  className={PRIMARY_ACTION}
                >
                  <Download aria-hidden className="size-4" />
                  {m.season_story_save_story()}
                </button>
              )}
              <div className={cn("grid gap-2", actions.video && "grid-cols-2")}>
                {actions.video ? (
                  <button
                    type="button"
                    onClick={actions.onSaveStory}
                    disabled={actions.storyBusy}
                    className={SECONDARY_ACTION}
                  >
                    <Download aria-hidden className="size-4" />
                    {m.season_story_save_image()}
                  </button>
                ) : null}
                <button type="button" onClick={actions.onOpenReport} className={SECONDARY_ACTION}>
                  {m.season_story_details()}
                </button>
              </div>
              <p role="alert" className={actions.storyFailed ? "text-sm text-white/85" : "sr-only"}>
                {actions.storyFailed ? m.season_image_failed() : null}
              </p>
            </div>
          ) : (
            <p style={step(3)} className="font-mono text-lg font-bold text-(--accent)">
              {seasonAddress(card.login)}
            </p>
          )}
        </Screen>
      )
    }
  }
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
    case "languageRank":
      return `#${number(slide.rank)} ${m.season_story_language_rank_caption({
        total: number(slide.total),
        language: slide.language
      })}`
    case "place":
      return `#${number(slide.rank)} ${
        slide.country
          ? m.season_story_place_country({
              total: number(slide.total),
              country: countryName(slide.country)
            })
          : m.season_story_place_world({ total: number(slide.total) })
      }`
    case "rival":
      return `${m.season_story_rival_eyebrow()}: ${slide.rival.name}`
    case "finale":
      return plainText(
        own
          ? seasonHeadlineText(slide.headline)
          : m.season_story_finale_other({ name: card.name, year: season.year })
      )
  }
}

function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("season-story-screen relative flex h-full flex-col gap-4", className)}>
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
  /** A video frame shows the final number at once. */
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

/** The season's year as a large outline behind the screen, as on the share images. */
function Outline({ year }: { year: number }) {
  return (
    <span aria-hidden className="season-story-outline">
      {year}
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
