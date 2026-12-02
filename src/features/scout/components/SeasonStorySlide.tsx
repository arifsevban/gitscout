import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Download, Star, Swords } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { CountUp } from "@/features/scout/components/CountUp"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { SeasonHeadline, seasonHeadlineText } from "@/features/scout/components/SeasonHeadline"
import { STAT_ORDER } from "@/features/scout/constants/scoring.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, rarityLabel, statLabel, titleText } from "@/features/scout/helpers/player-text"
import { careerYearLabel } from "@/features/scout/helpers/season"
import { seasonBragText } from "@/features/scout/helpers/season-share-text"
import type { SeasonStorySlide as Slide } from "@/features/scout/helpers/season-story"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** The card's own size; the finale scales it to the frame. */
const CARD_WIDTH = 320
const CARD_HEIGHT = 480
/** Stats are printed out of 99 on the card. */
const STAT_MAX = 99

export type SeasonStoryActions = {
  onSaveStory: () => void
  storyBusy: boolean
  onSaveCard: () => void
  cardBusy: boolean
  onClose: () => void
}

type SeasonStorySlideProps = {
  slide: Slide
  report: SeasonReport
  voice: "own" | "other"
  occasion: CardOccasion | null
  /** The finale card's scale, measured from the frame. */
  cardScale: number
  actions: SeasonStoryActions
}

const dayMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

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
          <p style={step(2)} className="max-w-[28ch] text-lg text-pretty text-white/80">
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
              <span className="truncate font-mono text-sm text-white/70">
                @{card.login} · {card.position}
              </span>
            </div>
          </div>
          <p style={step(4)} className="season-story-hint font-mono text-xs text-white/60">
            {m.season_story_hint()} →
          </p>
        </Screen>
      )

    case "volume": {
      const max = Math.max(1, ...slide.weeks.map((week) => week.count))
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_volume_eyebrow({ year: season.year })}</Eyebrow>
          <BigNumber index={1} value={slide.contributions}>
            <CountUp value={slide.contributions} format={plain} delay={250} />
          </BigNumber>
          <Unit index={2}>{m.season_story_volume_unit()}</Unit>
          <div aria-hidden className="mt-auto flex h-[34cqh] items-end gap-px">
            {slide.weeks.map((week, index) => (
              <span
                key={week.start}
                style={{ ...step(index), height: `${(week.count / max) * 100}%` }}
                className={cn(
                  "season-story-bar min-h-0.5 flex-1 rounded-t-[2px]",
                  week.start === slide.peak?.start ? "bg-(--accent)" : "bg-white/30"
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

    case "rhythm":
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_rhythm_eyebrow()}</Eyebrow>
          <BigNumber index={1} value={slide.streak}>
            <CountUp value={slide.streak} format={plain} delay={250} />
          </BigNumber>
          <Unit index={2}>{m.season_story_rhythm_unit()}</Unit>
          {/* One square a week, a row a quarter: the year at a glance. */}
          <ol
            aria-label={m.season_story_rhythm_label({
              active: season.activeWeeks,
              total: season.weeks.length
            })}
            className="my-auto grid grid-cols-13 gap-1.5"
          >
            {season.weeks.map((week, index) => (
              <li
                key={week.start}
                style={step(index)}
                className={cn(
                  "season-story-dot aspect-square rounded-[3px]",
                  week.count > 0 ? "bg-(--accent)" : "bg-white/12"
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
      const title = slide.record
        ? m.season_story_career_record()
        : slide.growth !== null && slide.growth > 0
          ? m.season_story_career_up({ pct: slide.growth })
          : m.season_story_career_nth({ nth: slide.nth })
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
            className="mt-auto flex h-[38cqh] items-end gap-1.5"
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
                        current ? "bg-(--accent)" : "bg-white/30"
                      )}
                    />
                  </span>
                  <span
                    className={cn(
                      "text-center font-mono text-[11px] tabular-nums",
                      current ? "font-bold text-white" : "text-white/60"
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

    case "card":
      return (
        <Screen>
          <Eyebrow index={0}>
            {own ? m.season_story_card_eyebrow_own() : m.season_story_card_eyebrow_other()}
          </Eyebrow>
          <p style={step(1)} className="season-share-headline flex items-baseline gap-4">
            <span className="text-[clamp(5rem,34cqw,10rem)] text-(--tier)">
              <CountUp value={card.ovr} format={plain} delay={250} />
            </span>
            <span className="text-[clamp(1.75rem,9cqw,3rem)]">{rarityLabel(card.rarity)}</span>
          </p>
          <p style={step(2)} className="text-lg font-semibold text-white/85">
            {titleText(card.title)} · {card.position}
          </p>
          <dl className="my-auto flex flex-col gap-3">
            {STAT_ORDER.map((key, index) => {
              const value = card.stats[key].value
              const strongest = key === slide.strongest
              return (
                <div
                  key={key}
                  style={step(index + 3)}
                  className="season-story-row grid grid-cols-[7.5rem_1fr_2.25rem] items-center gap-3"
                >
                  <dt className={cn("truncate text-sm", strongest ? "font-bold" : "text-white/75")}>
                    {statLabel(key)}
                  </dt>
                  <dd className="h-2 overflow-hidden rounded-full bg-white/12">
                    <span
                      style={{ ...step(index), width: `${(value / STAT_MAX) * 100}%` }}
                      className={cn(
                        "season-story-fill-x block h-full rounded-full",
                        strongest ? "bg-(--accent)" : "bg-white/70"
                      )}
                    />
                  </dd>
                  <dd
                    className={cn(
                      "text-end font-mono text-base font-bold tabular-nums",
                      strongest && "text-(--accent)"
                    )}
                  >
                    {value}
                  </dd>
                </div>
              )
            })}
          </dl>
          <Facts index={9}>
            <li>
              {m.season_story_card_strongest({
                stat: statLabel(slide.strongest),
                value: card.stats[slide.strongest].value
              })}
            </li>
            <li>{m.season_story_card_note()}</li>
          </Facts>
        </Screen>
      )

    case "place":
      return (
        <Screen>
          <Eyebrow index={0}>{m.season_story_place_eyebrow()}</Eyebrow>
          <p
            style={step(1)}
            className="season-share-headline my-auto text-[clamp(6rem,42cqw,13rem)] text-(--accent) tabular-nums"
          >
            #<CountUp value={slide.rank} format={plain} delay={250} />
          </p>
          <p style={step(2)} className="text-2xl font-bold text-pretty">
            {slide.country
              ? m.season_story_place_country({
                  total: number(slide.total),
                  country: countryName(slide.country)
                })
              : m.season_story_place_world({ total: number(slide.total) })}
          </p>
          <div style={step(3)} className="flex items-center gap-3">
            <RarityChip ovr={card.ovr} rarity={card.rarity} />
            <span className="truncate text-sm text-white/75">
              {card.name} · {titleText(card.title)}
            </span>
          </div>
        </Screen>
      )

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
          <div style={step(2)} className="my-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <Face name={card.name} avatar={card.avatarUrl} ovr={card.ovr} rarity={card.rarity} />
            <Swords aria-hidden className="size-7 text-white/60" />
            <Face
              name={rival.name}
              avatar={rival.avatarUrl}
              ovr={rival.ovr}
              rarity={rival.rarity}
            />
          </div>
          <p style={step(3)} className="text-base text-pretty text-white/80">
            {titleText(rival.title)} ·{" "}
            {own ? m.season_rival_caption_own() : m.season_rival_caption_other()}
          </p>
          <Link
            style={step(4)}
            to="/{-$lang}/vs/$left/$right"
            params={{ lang, left: card.login, right: rival.login }}
            className="season-story-action inline-flex h-12 w-fit items-center gap-2 rounded-full bg-white px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-(--accent)/60"
          >
            <Swords aria-hidden className="size-4" />
            {m.season_rival_duel()}
          </Link>
        </Screen>
      )
    }

    case "finale": {
      const brag = seasonBragText(report.ranking)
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
          {brag ? (
            <p
              style={step(1)}
              className="season-share-headline inline-flex items-center gap-1.5 rounded-full bg-(--accent) px-3.5 py-1.5 text-base text-black"
            >
              <Star aria-hidden className="size-3.5 fill-current" />
              {brag}
            </p>
          ) : null}
          <div
            style={{ ...step(2), width: CARD_WIDTH * cardScale, height: CARD_HEIGHT * cardScale }}
            className="season-share-card relative my-auto shrink-0"
          >
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{ transform: `scale(${cardScale})` }}
            >
              <PlayerCard player={card} occasion={occasion ?? undefined} />
            </div>
          </div>
          <div style={step(3)} className="season-story-action flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={actions.onSaveStory}
              disabled={actions.storyBusy}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-(--accent) px-6 font-bold text-black outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60"
            >
              <Download aria-hidden className="size-4" />
              {m.season_story_save_story()}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={actions.onSaveCard}
                disabled={actions.cardBusy}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/12 px-3 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60"
              >
                <Download aria-hidden className="size-4" />
                {m.season_story_save_card()}
              </button>
              <button
                type="button"
                onClick={actions.onClose}
                className="inline-flex h-11 items-center justify-center rounded-full bg-white/12 px-3 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                {m.season_story_details()}
              </button>
            </div>
          </div>
        </Screen>
      )
    }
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
    <p style={step(index)} className="font-mono text-sm font-semibold text-(--accent)">
      {children}
    </p>
  )
}

/** As large as the frame allows: a short number fills the width, a long one shrinks to fit. */
function BigNumber({
  children,
  index,
  value
}: {
  children: ReactNode
  index: number
  value: number
}) {
  const chars = number(value).length
  return (
    <p
      style={{ ...step(index), fontSize: `min(${Math.round(150 / chars)}cqw, 48cqw, 15rem)` }}
      className="season-share-headline -mb-2 tabular-nums"
    >
      {children}
    </p>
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
    <ul style={step(index)} className="flex flex-col gap-1 text-base text-white/80">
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
        src={avatarSrc(avatar, 192)}
        alt=""
        width={96}
        height={96}
        className="size-24 rounded-full bg-white/10 ring-2 ring-(--tier)"
      />
      <span className="w-full truncate text-base font-bold">{name}</span>
      <RarityChip ovr={ovr} rarity={rarity} />
    </div>
  )
}
