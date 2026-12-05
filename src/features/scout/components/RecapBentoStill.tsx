import type { CSSProperties, ReactNode } from "react"

import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { countryName } from "@/features/scout/helpers/player-country"
import { number, rarityLabel } from "@/features/scout/helpers/player-text"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import type { SeasonStorySlide, SummaryFact } from "@/features/scout/helpers/season-story"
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

type RecapBentoStillProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The recap's summary as an upright story picture without the player card: the brand at the top, the
 * person's photo and card line, then the year's numbers as a bento of small cards from their own deck (the
 * card's metal, face and finish), most important first. Drawn at the story's 540×960 so it saves the same way.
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
  const repos = fact("repos")
  const spark = contributions ? sparklinePaths(contributions.weeks, SPARK) : null
  const style = {
    width: STORY_FRAME.width,
    height: STORY_FRAME.height,
    "--tier": SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT
  } as CSSProperties

  return (
    <div
      style={style}
      className="season-share relative flex flex-col gap-6 overflow-hidden px-8 pt-8 pb-7 text-white"
    >
      <header className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-mono text-sm font-bold tracking-[0.08em]">
          <img src="/logo.svg" alt="" width={22} height={22} className="size-5.5" />
          {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
          <span lang="en">GITSCOUT</span>
        </p>
        <p className="font-mono text-sm font-semibold text-white/70 tabular-nums">{year}</p>
      </header>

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
          <p className="season-share-headline text-[44px] leading-none">
            {m.season_summary_year({ year })}
          </p>
          <p className="truncate font-mono text-base text-white/80">@{card.login}</p>
          <p className="w-fit rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-neutral-950">
            {rarityLabel(card.rarity)} · {card.ovr} · {card.position}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-3">
        {contributions ? (
          <Tile rarity={card.rarity} label={summaryLabel(contributions)} className="col-span-4">
            <Value text={number(contributions.value)} size="text-[56px]" />
            {spark ? (
              <svg
                aria-hidden
                viewBox={`0 0 ${SPARK.width} ${SPARK.height}`}
                preserveAspectRatio="none"
                className="scout-card-accent mt-auto h-14 w-full"
              >
                <path d={spark.area} fill="currentColor" opacity={0.18} />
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
        {streak ? (
          <Tile rarity={card.rarity} label={m.recap_cover_streak()} className="col-span-2">
            <Value text={number(streak.value)} unit={m.recap_cover_day_unit()} />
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
        <Tile rarity={card.rarity} label={m.recap_cover_stars()} className="col-span-2">
          <Value text={number(report.player.career.stars)} size="text-[30px]" />
        </Tile>
        {languages && languages.names.length > 0 ? (
          <Tile rarity={card.rarity} label={summaryLabel(languages)} className="col-span-6">
            <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-2">
              {languages.names.map((name) => (
                <li key={name} className="flex items-center gap-1.5 text-sm font-bold">
                  <LanguageIcon name={name} loading="eager" className="size-5 text-[11px]" />
                  {name}
                </li>
              ))}
            </ul>
          </Tile>
        ) : null}
        {place ? (
          <Tile rarity={card.rarity} label={summaryLabel(place)} className="col-span-6" row>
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
        {repos && repos.names.length > 0 ? (
          <Tile rarity={card.rarity} label={summaryLabel(repos)} className="col-span-6">
            {/* Most worked on first; the order is the ranking, so no share is shown. */}
            <ol className="mt-auto flex flex-col gap-1 font-mono text-sm font-bold">
              {repos.names.map((name, index) => (
                <li key={name} className="flex min-w-0 items-baseline gap-2">
                  <span className="scout-card-accent tabular-nums">{index + 1}</span>
                  <span className="truncate">{name}</span>
                </li>
              ))}
            </ol>
          </Tile>
        ) : null}
      </div>

      <p className="mt-auto flex items-center gap-2 font-mono text-base font-bold text-(--accent)">
        <img src="/logo.svg" alt="" width={20} height={20} className="size-5" />
        {seasonAddress(card.login)}
      </p>
    </div>
  )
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
 * texture and finish, the label along the top. `row` lays label and value side by side for a full-width strip.
 */
function Tile({
  rarity,
  label,
  className,
  row,
  children
}: {
  rarity: Rarity
  label: string
  className?: string
  row?: boolean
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
          "scout-card-inner relative flex min-h-0 flex-1 rounded-[14px] px-4 py-3.5",
          row ? "items-center justify-between" : "min-h-28 flex-col gap-2"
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
        <p className="scout-card-muted relative font-mono text-[11px] font-semibold tracking-widest uppercase">
          {label}
        </p>
        <div className={cn("relative flex", row ? "items-center" : "flex-1 flex-col justify-end")}>
          {children}
        </div>
      </div>
    </div>
  )
}
