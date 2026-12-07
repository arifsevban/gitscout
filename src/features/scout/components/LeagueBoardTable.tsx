import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { BadgeCheck, ChevronRight, Lock, Sparkles, Trophy, Users } from "lucide-react"
import { cn } from "cn"

import { LEAGUE_ACTIVE_MIN } from "@/constants/league.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { CompanyLogo } from "@/features/scout/components/CompanyLogo"
import type { LeagueBoard, LeagueBoardEntry } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

const ROW_CLASS = "flex items-center gap-3 px-3 py-3 sm:px-4"
const LINK_CLASS =
  "transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"

type LeagueBoardTableProps = {
  board: LeagueBoard
  /** The person's own friend leagues by their ranking key, so only their rows link to the league. */
  codes: ReadonlyMap<string, string>
}

/**
 * Leagues ranked by their best members this month. A league people really take part in carries its verified
 * count; a company league no one has joined yet reads "automatic", since GitHub profiles alone formed it.
 */
export function LeagueBoardTable({ board, codes }: LeagueBoardTableProps) {
  return (
    <section aria-labelledby="league-board-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="league-board-heading" className="text-lg font-semibold">
          {m.league_board_heading()}
        </h2>
        <p className="text-sm text-muted-foreground">
          {m.league_board_meta({ count: board.entries.length, days: board.daysLeft })}
        </p>
      </div>
      {board.entries.length === 0 ? (
        <p className="surface px-4 py-6 text-sm text-muted-foreground">{m.league_board_empty()}</p>
      ) : (
        <ol className="surface flex flex-col divide-y overflow-hidden">
          {board.entries.map((entry) => (
            <li key={`${entry.kind}:${entry.id}`}>
              <BoardRow entry={entry} code={codes.get(entry.id)} />
            </li>
          ))}
        </ol>
      )}
      <Legend />
    </section>
  )
}

function BoardRow({ entry, code }: { entry: LeagueBoardEntry; code: string | undefined }) {
  const lang = getLangParam()
  const content = (end: ReactNode) => (
    <>
      <span className="w-6 shrink-0 text-center font-mono text-sm text-muted-foreground tabular-nums">
        {entry.rank}
      </span>
      {entry.kind === "company" ? (
        <CompanyLogo name={entry.name} logo={entry.logo} size={32} />
      ) : (
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-[22%] bg-muted ring-1 ring-border ring-inset"
        >
          <Users className="size-4 text-muted-foreground" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{entry.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {entry.kind === "company" ? m.league_board_company() : m.league_board_friend()} ·{" "}
          {m.league_members({ count: entry.members })}
        </span>
      </span>
      <Faces entry={entry} />
      <Standing entry={entry} />
      <span className="w-10 shrink-0 text-end font-mono text-sm font-semibold tabular-nums">
        {entry.score === null ? null : (
          <>
            {entry.score}
            <span className="sr-only"> {m.league_points()}</span>
          </>
        )}
      </span>
      {end}
    </>
  )

  if (entry.kind === "company") {
    return (
      <Link
        to="/{-$lang}/league/c/$slug"
        params={{ lang, slug: entry.id }}
        className={cn(ROW_CLASS, LINK_CLASS)}
      >
        {content(<ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />)}
      </Link>
    )
  }
  if (code) {
    return (
      <Link
        to="/{-$lang}/league/$code"
        params={{ lang, code }}
        className={cn(ROW_CLASS, LINK_CLASS)}
      >
        {content(<ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />)}
      </Link>
    )
  }
  // A friend league's code is its invite, so outsiders see the row without a way in.
  return (
    <div className={ROW_CLASS}>
      {content(
        <span className="flex size-4 shrink-0 items-center justify-center">
          <Lock aria-hidden className="size-3.5 text-muted-foreground" />
          <span className="sr-only">{m.league_board_private()}</span>
        </span>
      )}
    </div>
  )
}

/** Verified members for a league people joined; "automatic" for one only GitHub profiles make up. */
function Standing({ entry }: { entry: LeagueBoardEntry }) {
  if (entry.verified >= LEAGUE_ACTIVE_MIN) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-verified">
        <BadgeCheck aria-hidden className="size-3.5" />
        {m.league_board_verified({ count: entry.verified })}
      </span>
    )
  }
  // A friend league's members all joined themselves, it is only small.
  if (entry.kind === "friend") {
    return (
      <span className="shrink-0 text-xs text-muted-foreground">
        {m.league_board_verified({ count: entry.verified })}
      </span>
    )
  }
  return (
    <span className="shrink-0 rounded-full border border-dashed px-2 py-0.5 text-[0.6875rem] text-muted-foreground">
      {m.league_board_auto()}
    </span>
  )
}

function Legend() {
  const items = [
    {
      icon: <Trophy aria-hidden className="size-3.5" />,
      term: m.league_board_legend_score_term(),
      text: m.league_board_legend_score()
    },
    {
      icon: <BadgeCheck aria-hidden className="size-3.5 text-verified" />,
      term: m.league_board_legend_verified_term(),
      text: m.league_board_legend_verified()
    },
    {
      icon: <Sparkles aria-hidden className="size-3.5" />,
      term: m.league_board_legend_auto_term(),
      text: m.league_board_legend_auto()
    }
  ]
  return (
    <dl className="flex flex-col gap-1.5 px-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <div key={item.term} className="flex gap-1.5">
          <dt className="flex h-4 shrink-0 items-center gap-1 font-medium text-foreground">
            {item.icon}
            {item.term}
          </dt>
          <dd className="text-pretty">{item.text}</dd>
        </div>
      ))}
    </dl>
  )
}

function Faces({ entry }: { entry: LeagueBoardEntry }) {
  return (
    <span aria-hidden className="flex w-14 shrink-0 items-center -space-x-2 max-sm:hidden">
      {entry.initials.map((initial, index) => (
        <span
          key={index}
          className="flex size-6 items-center justify-center rounded-full bg-accent text-[0.6875rem] font-semibold text-foreground ring-2 ring-card"
        >
          {initial}
        </span>
      ))}
      {entry.faces.map((face) => (
        <img
          key={face.login}
          src={avatarSrc(face.avatarUrl, 24)}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          className="size-6 rounded-full bg-muted ring-2 ring-card"
        />
      ))}
    </span>
  )
}
