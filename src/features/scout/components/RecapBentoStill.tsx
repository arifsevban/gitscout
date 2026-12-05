import type { CSSProperties, ReactNode } from "react"

import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { SeasonStoryMark } from "@/features/scout/components/SeasonStoryBrand"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import {
  LANGUAGE_ICONS,
  LIGHT_LANGUAGE_ICONS
} from "@/features/scout/constants/language-icons.constants"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, percent, rarityLabel } from "@/features/scout/helpers/player-text"
import { seasonGrowth } from "@/features/scout/helpers/season"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
import { dayMonth } from "@/features/scout/helpers/season-story-text"
import {
  capitalize,
  monthName,
  summaryLabel,
  weekdayName
} from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import { STORY_FRAME } from "@/features/scout/helpers/story-frame"
import type { Rarity } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

const SPARK = { width: 300, height: 64 }

/** Room under the weekly line, so its quiet weeks sit above the cell's floor with the fill running under them. */
const SPARK_FLOOR = 14

type RecapBentoStillProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The recap's summary as an upright story picture without the player card: the
 * person's photo and card line, then the year's numbers as a bento of small cards from their own deck (the
 * card's metal, face and finish): the year's count beside its growth, the rhythm, the standing, languages and
 * repos side by side, and the year's record day. Drawn at the story's 540×960 so it saves the same way.
 */
export function RecapBentoStill({ report, slides }: RecapBentoStillProps) {
  const { card, season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")
  const weekday = fact("weekday")
  const languages = fact("languages")
  const place = fact("place")
  const change = seasonGrowth(season)
  // As on the story's career screen: an unfinished year against a whole one only ever looks short, so a
  // fall shows once the season closes.
  const growth = change !== null && (report.final || change > 0) ? change : null
  // The report keeps up to five; the story's own summary shows three, this taller cell all of them.
  const repos = report.repos
  // A white logo vanishes on a light metal face; the Icon card's face is dark and keeps it as drawn.
  const darkLogo = (name: string) => {
    const icon = LANGUAGE_ICONS[name]
    return card.rarity !== "icon" && icon !== undefined && LIGHT_LANGUAGE_ICONS.has(icon)
  }
  const spark = contributions ? sparklinePaths(contributions.weeks, SPARK) : null
  const style = {
    width: STORY_FRAME.width,
    height: STORY_FRAME.height,
    "--tier": SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    // The story frame's ink, which the brand row reads.
    "--ink": "#fff",
    "--ink-soft": "rgb(255 255 255 / 0.84)"
  } as CSSProperties

  return (
    <div style={style} className="season-share relative flex flex-col overflow-hidden text-white">
      {/* The brand at the foot, as on the story's own saved screens. */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 px-8 pt-12 pb-4">
        <div className="flex items-center gap-5">
          <img
            src={avatarSrc(card.avatarUrl, 192)}
            alt=""
            crossOrigin="anonymous"
            width={96}
            height={96}
            className="size-24 shrink-0 rounded-3xl object-cover ring-2 ring-(--tier) ring-offset-4 ring-offset-neutral-950"
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            {/* The season is in the corner; the heading names whose year it is. */}
            <p className="season-share-headline line-clamp-2 text-[38px] leading-[1.05]">
              {card.name}
            </p>
            <p className="truncate font-mono text-base text-white/80">@{card.login}</p>
            <p className="w-fit rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-neutral-950">
              {rarityLabel(card.rarity)} · {card.ovr} · {card.position}
            </p>
          </div>
        </div>

        {/* Read top down as the questions come: how much, against last year; when; where it stands; on what. */}
        <div className="grid grid-cols-6 gap-3">
          {contributions ? (
            <Tile
              rarity={card.rarity}
              label={summaryLabel(contributions)}
              className={growth !== null ? "col-span-4" : "col-span-6"}
            >
              <Value text={number(contributions.value)} size="text-[56px]" />
              {spark ? (
                <svg
                  aria-hidden
                  viewBox={`0 0 ${SPARK.width} ${SPARK.height + SPARK_FLOOR}`}
                  preserveAspectRatio="none"
                  // Bled to the cell's edges: the inner face's padding is taken back on the sides and the foot.
                  className="scout-card-accent -mx-4 mt-auto -mb-3.5 h-16 w-[calc(100%+2rem)] max-w-none"
                >
                  {/* The fill reaches the foot of the drawing, below the line's own floor. */}
                  <path
                    d={`${spark.line}L${SPARK.width} ${SPARK.height + SPARK_FLOOR}L0 ${SPARK.height + SPARK_FLOOR}Z`}
                    fill="currentColor"
                    opacity={0.18}
                  />
                  <path
                    d={spark.line}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
            </Tile>
          ) : null}
          {growth !== null && season.previous ? (
            <Tile rarity={card.rarity} label={m.recap_cover_growth()} className="col-span-2">
              <Value text={`${growth > 0 ? "+" : ""}${percent(growth)}`} size="text-[30px]" />
              <span className="mt-1 font-mono text-xs font-semibold tabular-nums opacity-70">
                {year - 1}: {number(season.previous)}
              </span>
            </Tile>
          ) : null}
          {streak ? (
            <Tile rarity={card.rarity} label={m.recap_cover_streak()} className="col-span-2">
              <Value
                text={number(streak.value)}
                unit={m.recap_cover_day_unit()}
                size="text-[30px]"
              />
            </Tile>
          ) : null}
          {month ? (
            <Tile rarity={card.rarity} label={m.recap_cover_month()} className="col-span-2">
              <Value text={capitalize(monthName(month.month, year))} size="text-[26px]" />
            </Tile>
          ) : null}
          {weekday ? (
            <Tile rarity={card.rarity} label={summaryLabel(weekday)} className="col-span-2">
              <Value text={capitalize(weekdayName(weekday.day, "long"))} size="text-[26px]" />
            </Tile>
          ) : null}
          {place ? (
            <Tile rarity={card.rarity} label={summaryLabel(place)} className="col-span-3" bigLabel>
              <span className="flex items-center gap-2.5">
                <Value text={`#${number(place.rank)}`} size="text-[34px]" />
                {place.country ? (
                  <FlagImage
                    src={COUNTRY_FLAG_URLS[place.country]}
                    label={countryName(place.country)}
                    loading="eager"
                    className="h-6 w-auto rounded-xs"
                  />
                ) : null}
              </span>
            </Tile>
          ) : null}
          <Tile
            rarity={card.rarity}
            label={m.recap_cover_stars()}
            className={place ? "col-span-3" : "col-span-6"}
          >
            <Value text={number(report.player.career.stars)} size="text-[30px]" />
          </Tile>
          {languages && languages.names.length > 0 ? (
            <Tile rarity={card.rarity} label={summaryLabel(languages)} className="col-span-3" list>
              <ul className="flex flex-col gap-1.5">
                {languages.names.map((name) => (
                  <li key={name} className="flex items-center gap-1.5 text-sm font-bold">
                    <LanguageIcon
                      name={name}
                      loading="eager"
                      className={cn("size-4.5 text-[10px]", darkLogo(name) && "brightness-0")}
                    />
                    {name}
                  </li>
                ))}
              </ul>
            </Tile>
          ) : null}
          {repos.length > 0 ? (
            <Tile rarity={card.rarity} label={m.recap_cover_repos()} className="col-span-3" list>
              {/* Most worked on first; the order is the ranking, so no share is shown. */}
              <ol className="flex flex-col gap-1 font-mono text-sm font-bold">
                {repos.map((name, index) => (
                  <li key={name} className="flex min-w-0 items-baseline gap-2">
                    <span className="scout-card-accent tabular-nums">{index + 1}</span>
                    <span className="truncate">{fitRepoName(name)}</span>
                  </li>
                ))}
              </ol>
            </Tile>
          ) : null}
          {season.peakDay ? (
            <Tile
              rarity={card.rarity}
              label={m.recap_cover_peak_day()}
              className="col-span-6"
              inline
            >
              <span className="flex items-baseline gap-2">
                <Value text={dayMonth(season.peakDay.date)} size="text-[24px]" />
                <span className="font-mono text-sm font-bold opacity-75">
                  {m.recap_cover_peak_count({ count: number(season.peakDay.count) })}
                </span>
              </span>
            </Tile>
          ) : null}
        </div>
      </div>
      <div className="flex px-6 pb-5">
        <SeasonStoryMark />
      </div>
    </div>
  )
}

/** Longest repo name a half-width cell holds on one line beside its number. */
const REPO_NAME_FIT = 20

/**
 * A repo as the cell fits it: an organisation's repo keeps its owner ("virastack/start") while that fits,
 * and drops to the repo's own name ("virastack.com") when it would run past the cell.
 */
function fitRepoName(name: string): string {
  const slash = name.indexOf("/")
  return name.length > REPO_NAME_FIT && slash >= 0 ? name.slice(slash + 1) : name
}

/** A number set like the card's rating, a unit beside it set smaller. */
function Value({
  text,
  unit,
  size = "text-[44px]"
}: {
  text: string
  unit?: string
  size?: string
}) {
  return (
    <span className="flex items-baseline gap-1">
      <span
        className={cn(
          "scout-card-accent font-mono leading-none font-bold tracking-tighter tabular-nums",
          size
        )}
      >
        {text}
      </span>
      {unit ? <span className="text-base font-bold">{unit}</span> : null}
    </span>
  )
}

/**
 * One cell of the bento as a small card from the person's deck: the player card's metal frame, face, dot
 * texture and finish, the label along the top. `bigLabel` sets the label a step larger for a wide cell.
 */
function Tile({
  rarity,
  label,
  className,
  bigLabel,
  list,
  inline,
  children
}: {
  rarity: Rarity
  label: string
  className?: string
  bigLabel?: boolean
  list?: boolean
  /** A thin full-width strip: the label and the value on one line. */
  inline?: boolean
  children: ReactNode
}) {
  return (
    <div
      data-rarity={rarity}
      className={cn("scout-card relative flex overflow-hidden rounded-[18px] p-1", className)}
    >
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[18px]"
      />
      <div
        className={cn(
          "scout-card-inner relative flex min-h-0 flex-1 overflow-hidden rounded-[14px] px-4 py-3.5",
          inline ? "items-center justify-between gap-3" : "min-h-28 flex-col gap-2"
        )}
      >
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[14px]"
        />
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[14px]"
        />
        <p
          className={cn(
            "scout-card-muted relative font-mono font-semibold tracking-widest uppercase",
            bigLabel ? "text-sm" : "text-[11px]"
          )}
        >
          {label}
        </p>
        {/* Numbers sit at the foot of their cell; lists start right under the label. */}
        <div
          className={cn(
            "relative flex",
            inline ? "items-center" : list ? "flex-col" : "flex-1 flex-col justify-end"
          )}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
