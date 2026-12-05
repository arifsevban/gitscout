import { Fragment } from "react"
import type { ReactNode } from "react"

import { cn } from "cn"

import { FlagImage } from "@/features/scout/components/FlagImage"
import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { SeasonStoryPart as Part } from "@/features/scout/components/SeasonStoryPart"
import { SeasonStoryScreen as Screen } from "@/features/scout/components/SeasonStoryScreen"
import { PLAYER_CARD_SIZE } from "@/features/scout/constants/card-size.constants"
import { COUNTRY_FLAG_URLS } from "@/features/scout/constants/country-flag.constants"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { seasonAddress } from "@/features/scout/helpers/season-share-text"
import type { SeasonStorySlide as Slide, SummaryFact } from "@/features/scout/helpers/season-story"
import { step } from "@/features/scout/helpers/season-story-step"
import {
  recapTitleLines,
  summaryLabel,
  summaryValue
} from "@/features/scout/helpers/season-summary-text"
import { sparklinePaths } from "@/features/scout/helpers/sparkline"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonStoryActions } from "@/features/scout/types/season-story.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

type SeasonStoryFinaleSlideProps = {
  slide: Extract<Slide, { kind: "finale" }>
  report: SeasonReport
  own: boolean
  wide: boolean
  cardScale: number
  occasion: CardOccasion | null
  actions: SeasonStoryActions | undefined
}

export function SeasonStoryFinaleSlide({
  slide,
  report,
  own,
  wide,
  cardScale,
  occasion,
  actions
}: SeasonStoryFinaleSlideProps) {
  const { card, season } = report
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
      free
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
