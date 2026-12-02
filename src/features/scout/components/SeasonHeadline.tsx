import { Fragment } from "react"

import { cn } from "cn"

import { number } from "@/features/scout/helpers/player-text"
import type { SeasonHeadline as Headline } from "@/features/scout/helpers/season-highlight"
import * as m from "@/paraglide/messages.js"

/** The share headline's message for one season, with its `*accent*` marks and line break. */
export function seasonHeadlineText(headline: Headline): string {
  switch (headline.kind) {
    case "years":
      return m.season_share_hl_years({ years: headline.years })
    case "first":
      return m.season_share_hl_first()
    case "best":
      return m.season_share_hl_best()
    case "bigger":
      return m.season_share_hl_bigger()
    case "streak":
      return m.season_share_hl_streak({ days: number(headline.days) })
    case "every-week":
      return m.season_share_hl_every_week()
    case "active-days":
      return m.season_share_hl_active_days({ days: number(headline.days) })
    case "weeks":
      return m.season_share_hl_weeks({ weeks: headline.weeks, total: headline.total })
    case "peak-week":
      return m.season_share_hl_peak_week({ count: number(headline.count) })
    case "contributions":
      return m.season_share_hl_contributions({ count: number(headline.count) })
  }
}

type SeasonHeadlineProps = {
  text: string
  className: string
  as?: "h2" | "p"
}

/**
 * Messages mark the accented words with `*…*` and the line break with `\n`, so each language places its own
 * emphasis.
 */
export function SeasonHeadline({ text, className, as: Tag = "h2" }: SeasonHeadlineProps) {
  const lines = text.split("\n")
  return (
    <Tag className={cn("season-share-headline", className)}>
      {lines.map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {lineIndex > 0 ? <br /> : null}
          {line.split("*").map((part, partIndex) =>
            partIndex % 2 === 1 ? (
              <span key={partIndex} className="text-(--accent)">
                {part}
              </span>
            ) : (
              part
            )
          )}
        </Fragment>
      ))}
    </Tag>
  )
}
