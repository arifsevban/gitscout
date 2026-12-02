import "@fontsource-variable/bricolage-grotesque/index.css"

import type { CSSProperties, ReactNode, Ref } from "react"

import { Star } from "lucide-react"

import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { SeasonHeadline, seasonHeadlineText } from "@/features/scout/components/SeasonHeadline"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_SIZE,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { number } from "@/features/scout/helpers/player-text"
import type { Season } from "@/features/scout/helpers/season"
import { seasonHeadline } from "@/features/scout/helpers/season-highlight"
import type { SeasonHeadline as Headline } from "@/features/scout/helpers/season-highlight"
import { seasonAddress, seasonBragText } from "@/features/scout/helpers/season-share-text"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { ListPlayer } from "@/features/scout/types/player.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** The card's own width; the image scales it with `zoom` so the copy stays a real, crisp card. */
const CARD_WIDTH = 320
const STORY_CARD_WIDTH = 276

type SeasonShareImageProps = {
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
 * The season's share image: a phone story (9:16). The card leads; around it one positive headline, the place
 * worth bragging about and three light facts. It never follows the site theme: the background takes the
 * card's rarity colour.
 */
export function SeasonShareImage({
  card,
  season,
  career,
  ranking,
  language,
  occasion,
  ref
}: SeasonShareImageProps) {
  const headline = seasonHeadline(season, career)
  const headlineText = seasonHeadlineText(headline)
  const brag = seasonBragText(ranking)
  const facts = factList(season, headline, language)
  const style = {
    width: SEASON_SHARE_SIZE.width,
    height: SEASON_SHARE_SIZE.height,
    "--tier": SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT
  } as CSSProperties

  return (
    <article ref={ref} style={style} className="season-share relative overflow-hidden text-white">
      {/* Instagram covers about 125px at the top and bottom of a story, so everything sits between. */}
      <div className="absolute inset-x-5 top-27 bottom-31 flex flex-col items-center gap-7 text-center">
        <div className="flex flex-col items-center gap-3">
          <p className="font-mono text-[12.5px] tracking-[0.06em] whitespace-nowrap text-white/75">
            {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
            <b lang="en" className="font-bold text-white">
              GITSCOUT
            </b>{" "}
            · @{card.login} · {season.year}
          </p>
          <SeasonHeadline text={headlineText} className="text-[48px]" />
          {brag ? <Brag text={brag} /> : null}
        </div>
        <Facts facts={facts} />
        <div className="season-share-card shrink-0" style={{ zoom: STORY_CARD_WIDTH / CARD_WIDTH }}>
          <PlayerCard player={card} occasion={occasion ?? undefined} />
        </div>
        <p className="font-mono text-sm font-bold text-(--accent)">{seasonAddress(card.login)}</p>
      </div>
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

function Brag({ text }: { text: string }) {
  return (
    <p className="season-share-headline inline-flex w-fit items-center gap-1.5 rounded-full bg-(--accent) px-3.5 py-1.5 text-[17px] text-[#05210f]">
      <Star aria-hidden className="size-3.5 fill-current" />
      {text}
    </p>
  )
}

function Facts({ facts }: { facts: Fact[] }): ReactNode {
  return (
    <dl className="season-share-headline grid w-full grid-cols-3 divide-x divide-white/15 text-center">
      {facts.map((fact) => (
        <div key={fact.label} className="flex min-w-0 flex-col-reverse gap-1 px-1">
          <dt className="text-[12.5px] font-medium tracking-normal text-white/75">{fact.label}</dt>
          <dd className="truncate text-[24px] leading-none font-extrabold">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}
