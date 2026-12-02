import "@fontsource-variable/bricolage-grotesque/index.css"

import type { CSSProperties, ReactNode, Ref } from "react"

import { Star } from "lucide-react"
import { cn } from "cn"

import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { SeasonHeadline, seasonHeadlineText } from "@/features/scout/components/SeasonHeadline"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_SIZES,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import type { SeasonShareFormat } from "@/features/scout/constants/season-share.constants"
import { number } from "@/features/scout/helpers/player-text"
import type { Season } from "@/features/scout/helpers/season"
import { seasonHeadline } from "@/features/scout/helpers/season-highlight"
import type { SeasonHeadline as Headline } from "@/features/scout/helpers/season-highlight"
import { seasonBragText } from "@/features/scout/helpers/season-share-text"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** The card's own width; each format scales it with `zoom` so the copy stays a real, crisp card. */
const CARD_WIDTH = 320
const CARD_WIDTHS: Record<SeasonShareFormat, number> = { story: 276, square: 216, wide: 336 }

type SeasonShareImageProps = {
  format: SeasonShareFormat
  card: ListPlayer
  season: Season
  career: SeasonReport["career"]
  ranking: SeasonReport["ranking"]
  /** The player's biggest language and its share (0-1); null hides it. */
  language: { name: string; share: number } | null
  /** The card's face: null is the real card. */
  occasion: CardOccasion | null
  ref?: Ref<HTMLElement>
}

/**
 * The season's share image in three sizes: a phone story (9:16), a square post and a wide link preview.
 * The card leads; around it one positive headline, the place worth bragging about and three light facts.
 * It never follows the site theme: the background takes the card's rarity colour.
 */
export function SeasonShareImage({
  format,
  card,
  season,
  career,
  ranking,
  language,
  occasion,
  ref
}: SeasonShareImageProps) {
  const size = SEASON_SHARE_SIZES[format]
  const headline = seasonHeadline(season, career)
  const headlineText = seasonHeadlineText(headline)
  const brag = seasonBragText(ranking)
  const facts = factList(season, headline, language)
  const style = {
    width: size.width,
    height: size.height,
    "--tier": SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT
  } as CSSProperties

  const cardNode = (
    <div className="season-share-card shrink-0" style={{ zoom: CARD_WIDTHS[format] / CARD_WIDTH }}>
      <PlayerCard player={card} occasion={occasion ?? undefined} />
    </div>
  )
  const top = (
    <p className="font-mono text-[12.5px] tracking-[0.06em] whitespace-nowrap text-white/75">
      {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
      <b lang="en" className="font-bold text-white">
        GITSCOUT
      </b>{" "}
      · @{card.login} · {season.year}
    </p>
  )
  const url = (
    <p className="font-mono text-sm font-bold text-(--accent)">gitscout.io/u/{card.login}</p>
  )

  return (
    <article
      ref={ref}
      data-format={format}
      style={style}
      className="season-share relative overflow-hidden text-white"
    >
      {format === "wide" ? (
        <div aria-hidden className="season-share-year">
          {season.year}
        </div>
      ) : null}

      {format === "story" ? (
        // Instagram covers about 125px at the top and bottom of a story, so everything sits between.
        <div className="absolute inset-x-5 top-27 bottom-31 flex flex-col items-center gap-7 text-center">
          <div className="flex flex-col items-center gap-3">
            {top}
            <SeasonHeadline text={headlineText} className="text-[48px]" />
            {brag ? <Brag text={brag} /> : null}
          </div>
          <Facts facts={facts} layout="row" />
          {cardNode}
          {url}
        </div>
      ) : format === "square" ? (
        <div className="absolute inset-9 flex items-center gap-7">
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {top}
            <SeasonHeadline text={headlineText} className="text-[38px]" />
            {brag ? <Brag text={brag} /> : null}
            <Facts facts={facts} layout="column" />
            {url}
          </div>
          {cardNode}
        </div>
      ) : (
        <div className="absolute inset-x-14 inset-y-14 flex items-center justify-between">
          <div className="flex w-82 flex-col gap-5 self-stretch">
            {top}
            <SeasonHeadline text={headlineText} className="text-[50px]" />
            {brag ? <Brag text={brag} large /> : null}
            <div className="mt-auto">{url}</div>
          </div>
          {cardNode}
          <div className="w-62">
            <Facts facts={facts} layout="column" align="end" large />
          </div>
        </div>
      )}
    </article>
  )
}

type Fact = { value: string; label: string }

/** Contributions, the favourite language and the best month: light facts a stranger enjoys reading. */
function factList(
  season: Season,
  headline: Headline,
  language: SeasonShareImageProps["language"]
): Fact[] {
  const locale = getLocale()
  const first: Fact =
    headline.kind === "contributions"
      ? { value: number(season.activeDays), label: m.season_share_active_days() }
      : { value: number(season.contributions), label: m.season_share_contributions() }
  const second: Fact = language
    ? {
        value: language.name,
        label: m.season_share_language({ pct: Math.round(language.share * 100) })
      }
    : { value: number(season.longestStreak), label: m.season_share_streak() }
  const facts = [first, second]
  if (season.bestMonth !== null) {
    const month = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(season.year, season.bestMonth, 1))
    )
    facts.push({ value: capitalize(month, locale), label: m.season_share_best_month() })
  }
  return facts
}

const capitalize = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)

function Brag({ text, large = false }: { text: string; large?: boolean }) {
  return (
    <p
      className={cn(
        "season-share-headline inline-flex w-fit items-center gap-1.5 rounded-full bg-(--accent) text-[#05210f]",
        large ? "px-4 py-2 text-[21px]" : "px-3.5 py-1.5 text-[17px]"
      )}
    >
      <Star aria-hidden className={cn("fill-current", large ? "size-4" : "size-3.5")} />
      {text}
    </p>
  )
}

type FactsProps = {
  facts: Fact[]
  layout: "row" | "column"
  align?: "start" | "end"
  /** The wide image is seen small in a feed, so its facts are drawn bigger. */
  large?: boolean
}

function Facts({ facts, layout, align = "start", large = false }: FactsProps): ReactNode {
  return (
    <dl
      className={cn(
        "season-share-headline",
        layout === "row"
          ? "grid w-full grid-cols-3 divide-x divide-white/15 text-center"
          : "flex flex-col gap-4",
        layout === "column" && align === "end" && "text-right"
      )}
    >
      {facts.map((fact) => (
        <div key={fact.label} className="flex min-w-0 flex-col-reverse gap-1 px-1">
          <dt
            className={cn(
              "font-medium tracking-normal text-white/75",
              large ? "text-base" : "text-[12.5px]"
            )}
          >
            {fact.label}
          </dt>
          <dd
            className={cn(
              "truncate leading-none font-extrabold",
              layout === "row" ? "text-[24px]" : large ? "text-[42px]" : "text-[32px]"
            )}
          >
            {fact.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
