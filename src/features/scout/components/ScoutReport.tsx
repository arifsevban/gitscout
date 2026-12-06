import type { ReactNode } from "react"

import { Activity, CalendarCheck, Star, TrendingDown, TrendingUp, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { ScoutNote } from "@/features/scout/components/ScoutNote"
import { WeeklyLine } from "@/features/scout/components/WeeklyLine"
import { nextRarity } from "@/features/scout/helpers/next-rarity"
import { personalNotes } from "@/features/scout/helpers/personal-notes"
import { number, percent, rarityLabel } from "@/features/scout/helpers/player-text"
import {
  activeWeeks,
  benchmarkOf,
  bestOwnRepo,
  isMostlyPrivate,
  nextTier,
  privateShare,
  scoutBand,
  teamSplit,
  topShare
} from "@/features/scout/helpers/scout-report"
import type { StrongStat } from "@/features/scout/helpers/strong-stat"
import type { BenchmarkKey, PlayerDetail } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type ScoutReportProps = {
  player: PlayerDetail
  /** The card's real rating; null while it must stay hidden (reveal, special faces). */
  ovr: number | null
  strong: StrongStat | null
  isOwner: boolean
}

/**
 * The profile's scouting report: four cards that answer how the player works (activity, consistency,
 * teamwork, impact) from the card's own figures, then the scout note, dosed by the card's level.
 */
export function ScoutReport({ player, ovr, strong, isOwner }: ScoutReportProps) {
  const pool = player.benchmarkPool
  const quiet = player.year.activeDays === 0 && player.career.stars === 0
  const share = (key: BenchmarkKey) => topShare(benchmarkOf(player.benchmarks, key))
  const hasShare = (["commits", "activeDays", "longestStreak", "stars", "followers"] as const).some(
    (key) => share(key) !== null
  )

  return (
    <section aria-labelledby="scout-report-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 id="scout-report-heading" className="text-xl font-semibold">
            {m.scout_report_title()}
          </h2>
          {ovr === null || !showsBand(ovr) ? null : <BandChip ovr={ovr} />}
        </div>
        {/* Says who the "top %" figures are measured against, only when one is shown. */}
        {hasShare && !quiet ? (
          <p className="text-xs text-pretty text-muted-foreground">
            {pool.position
              ? m.compare_title_position({ count: number(pool.total - 1), position: pool.position })
              : m.compare_title({ count: number(pool.total - 1) })}
          </p>
        ) : null}
      </div>

      {/* A profile with nothing public yet would get four cards of zeros; the note's first steps say enough. */}
      {quiet ? null : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
          {/* Paired by height in two columns: the two tall cards side by side, then the two short ones. */}
          <ActivityCard player={player} commitsTop={share("commits")} />
          <TeamCard player={player} />
          <ConsistencyCard
            player={player}
            daysTop={share("activeDays")}
            streakTop={share("longestStreak")}
          />
          <ImpactCard player={player} starsTop={share("stars")} followersTop={share("followers")} />
        </div>
      )}

      <ScoutNote
        login={player.login}
        ovr={ovr}
        isOwner={isOwner}
        archetype={player.archetype}
        stats={player.stats}
        strong={strong}
        peers={player.tierPeers}
        weeklyTotals={player.year.weeklyTotals ?? []}
        workStyle={player.workStyle}
        topRepos={player.topRepos}
        repoCount={player.positionBreakdown.repoCount}
      />
    </section>
  )
}

/**
 * The level chip: shown in the top band, and elsewhere only with more than 3 points to go, where the progress bar
 * under the card doesn't already say it. Under 50 there's no ranking at all.
 */
function showsBand(ovr: number): boolean {
  const band = scoutBand(ovr)
  if (band === "top") return true
  return band !== "starter" && nextRarity(ovr) === null
}

/** Where the card stands: the top band, or the points left to the next tier. */
function BandChip({ ovr }: { ovr: number }) {
  const next = nextTier(ovr)
  const top = scoutBand(ovr) === "top" || !next
  return (
    <span
      data-rarity={top ? undefined : next.rarity}
      className={cn(
        "rounded-full border border-current px-2.5 py-0.5 text-xs font-medium",
        top ? "text-chart-home" : "text-(--frame-2)"
      )}
    >
      {top
        ? m.scout_band_top()
        : m.scout_band_next({ points: number(next.left), rarity: rarityLabel(next.rarity) })}
    </span>
  )
}

function TraitCard({
  icon: Icon,
  title,
  children
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <article className="surface flex flex-col gap-3 p-4">
      <header className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-chart-home/10 text-chart-home">
          <Icon aria-hidden className="size-4" />
        </span>
        <h3 className="text-sm font-medium text-balance">{title}</h3>
      </header>
      {children}
    </article>
  )
}

/** The card's headline figure: a big number with what it counts beside it. */
function Figure({
  value,
  suffix,
  label,
  top
}: {
  value: string
  suffix?: string
  label: string
  top?: number | null
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="font-mono text-2xl leading-none font-semibold tabular-nums">
        {value}
        {suffix ? (
          <span className="text-sm font-normal text-muted-foreground">{suffix}</span>
        ) : null}
      </span>
      <span className="text-xs text-balance text-muted-foreground">{label}</span>
      {top ? <TopChip pct={top} /> : null}
    </p>
  )
}

function TopChip({ pct }: { pct: number }) {
  return (
    <span className="rounded-full bg-chart-home/10 px-1.5 py-0.5 font-mono text-[11px] leading-none font-medium text-chart-home tabular-nums">
      {m.scout_top({ pct: percent(pct) })}
    </span>
  )
}

function Row({ label, value, top }: { label: string; value: ReactNode; top?: number | null }) {
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-2">
        {top ? <TopChip pct={top} /> : null}
        <span className="font-mono font-semibold tabular-nums">{value}</span>
      </span>
    </li>
  )
}

function ActivityCard({ player, commitsTop }: { player: PlayerDetail; commitsTop: number | null }) {
  const { summary } = player.stats.act
  const contributions = summary.key === "act" ? summary.contributions : 0
  const weekly = player.year.weeklyTotals
  const privatePct = privateShare(weekly, player.workStyle)
  const tempo = personalNotes(player.login, weekly ?? [], undefined).find(
    (note) => note.kind === "tempo"
  )
  return (
    <TraitCard icon={Activity} title={m.trait_activity()}>
      <Figure value={number(contributions)} label={m.trait_activity_value()} />
      {weekly ? (
        <div className="flex h-16 [&_svg]:absolute [&_svg]:inset-0">
          <WeeklyLine totals={weekly} />
        </div>
      ) : null}
      <ul className="mt-auto flex flex-col gap-1.5">
        {tempo?.kind === "tempo" ? (
          <li className="flex items-start gap-2 text-xs text-pretty text-muted-foreground">
            {tempo.direction === "up" ? (
              <TrendingUp aria-hidden className="size-4 shrink-0 text-chart-home" />
            ) : (
              <TrendingDown aria-hidden className="size-4 shrink-0" />
            )}
            {tempo.times !== null
              ? m.personal_tempo_times({
                  from: number(tempo.from),
                  to: number(tempo.to),
                  times: number(tempo.times)
                })
              : (tempo.direction === "up" ? m.personal_tempo_up : m.personal_tempo_down)({
                  from: number(tempo.from),
                  to: number(tempo.to)
                })}
          </li>
        ) : null}
        <Row label={m.compare_commits()} value={number(player.year.commits)} top={commitsTop} />
        {/* A share, as in the personal notes: the raw private count isn't on the same scale as the total. */}
        {privatePct ? <Row label={m.trait_activity_private()} value={percent(privatePct)} /> : null}
      </ul>
    </TraitCard>
  )
}

function ConsistencyCard({
  player,
  daysTop,
  streakTop
}: {
  player: PlayerDetail
  daysTop: number | null
  streakTop: number | null
}) {
  const weeks = activeWeeks(player.year.weeklyTotals)
  const { summary } = player.stats.exp
  return (
    <TraitCard icon={CalendarCheck} title={m.trait_consistency()}>
      <Figure
        value={number(player.year.activeDays)}
        suffix="/365"
        label={m.trait_consistency_value()}
        top={daysTop}
      />
      <ul className="mt-auto flex flex-col gap-1.5">
        <Row label={m.compare_streak()} value={number(player.year.longestStreak)} top={streakTop} />
        {weeks ? (
          <Row
            label={m.trait_active_weeks()}
            value={
              <>
                {number(weeks.active)}
                <span className="font-normal text-muted-foreground">/{weeks.of}</span>
              </>
            }
          />
        ) : null}
        {summary.key === "exp" ? (
          <Row label={m.trait_active_years()} value={number(summary.years)} />
        ) : null}
      </ul>
    </TraitCard>
  )
}

const LEAN_TEXT = {
  own: m.trait_team_own,
  team: m.trait_team_team,
  mixed: m.trait_team_mixed
} as const

function TeamCard({ player }: { player: PlayerDetail }) {
  const split = teamSplit(player.workStyle)
  const { summary } = player.stats.rep
  const year = [
    { label: m.year_prs(), value: player.year.prs },
    { label: m.year_reviews(), value: player.year.reviews },
    { label: m.year_issues(), value: player.year.issues }
  ]
  return (
    <TraitCard icon={Users} title={m.trait_team()}>
      {split ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{LEAN_TEXT[split.lean]()}</p>
          <div aria-hidden className="flex h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="h-full bg-chart-home" style={{ width: `${split.ownPct}%` }} />
          </div>
          <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
            <span>{m.trait_team_own_repos({ pct: percent(split.ownPct) })}</span>
            <span>{m.trait_team_other_repos({ pct: percent(100 - split.ownPct) })}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">{m.trait_team_split_caption()}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">{m.year_title()}</p>
        <dl className="grid grid-cols-3 gap-x-4">
          {year.map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="font-mono text-xl leading-tight font-semibold tabular-nums">
                {number(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {isMostlyPrivate(privateShare(player.year.weeklyTotals, player.workStyle)) ? (
        <p className="text-xs text-pretty text-muted-foreground">{m.trait_team_private_note()}</p>
      ) : null}
      {summary.key === "rep" ? (
        <ul className="mt-auto flex flex-col gap-1.5">
          <Row label={m.trait_team_external()} value={number(summary.prs)} />
        </ul>
      ) : null}
    </TraitCard>
  )
}

function ImpactCard({
  player,
  starsTop,
  followersTop
}: {
  player: PlayerDetail
  starsTop: number | null
  followersTop: number | null
}) {
  const { summary } = player.stats.imp
  const best = bestOwnRepo(player.topRepos)
  return (
    <TraitCard icon={Star} title={m.trait_impact()}>
      <Figure value={number(player.career.stars)} label={m.trait_impact_value()} top={starsTop} />
      <ul className="mt-auto flex flex-col gap-1.5">
        <Row
          label={m.compare_followers()}
          value={number(player.career.followers)}
          top={followersTop}
        />
        {summary.key === "imp" ? (
          <Row label={m.trait_impact_forks()} value={number(summary.forks)} />
        ) : null}
        {best ? (
          <Row
            label={m.trait_impact_repo()}
            value={
              <span className="inline-flex items-baseline gap-1.5">
                <span className="max-w-32 truncate font-sans font-medium">
                  {best.fullName.split("/")[1] ?? best.fullName}
                </span>
                <Star aria-hidden className="size-3 self-center text-muted-foreground" />
                {number(best.stars)}
              </span>
            }
          />
        ) : null}
      </ul>
    </TraitCard>
  )
}
