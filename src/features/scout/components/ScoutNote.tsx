import { useState } from "react"
import type { ReactNode } from "react"

import { useQuery } from "@tanstack/react-query"
import { ArrowUpRight, Check, Fingerprint, Sparkles } from "lucide-react"

import { trackFeatureOnce } from "@/lib/analytics"

import { Button } from "@/components/ui/button"
import { repoChecksQueryOptions } from "@/features/scout/api/repo-checks.queries"
import { RichInlineText } from "@/features/scout/components/RichText"
import { personalNotes } from "@/features/scout/helpers/personal-notes"
import type { PersonalNote } from "@/features/scout/helpers/personal-notes"
import {
  archetypeNote,
  number,
  percent,
  rarityLabel,
  statLabel,
  strongStatText
} from "@/features/scout/helpers/player-text"
import type { RepoCheckId, RepoReport } from "@/features/scout/helpers/repo-checks"
import { goalsOverall, statGoals, tierPaths } from "@/features/scout/helpers/scout-goals"
import type { LeverId, StatGoal, TierPaths } from "@/features/scout/helpers/scout-goals"
import type { StrongStat } from "@/features/scout/helpers/strong-stat"
import type { PeerMetric, TierPeers } from "@/features/scout/helpers/tier-peers"
import type { Archetype, Stat, StatKey, WorkStyle } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ScoutNoteProps = {
  login: string
  archetype: Archetype
  stats: Record<StatKey, Stat>
  /** A bronze or silver card's stat that plays in a higher tier; leads the note in that tier's colour. */
  strong?: StrongStat | null
  /** The card's real rating, for the goals; null while it must stay hidden (reveal, special faces). */
  ovr: number | null
  /** The repo checklist is asked for only on the owner's own profile. */
  isOwner: boolean
  /** The last 52 weeks' contributions and the public commits boiled down, for the notes on how they work. */
  weeklyTotals: number[]
  workStyle?: WorkStyle
  /** Last year beside the next tier's median card; fills the right column when no tier is near. */
  peers: TierPeers | null
  /** Sits beside the note's three lines; the opened part spans the panel's full width under both. */
  aside: ReactNode
}

const PEER_LABELS: Record<PeerMetric, () => string> = {
  prs: m.scout_peer_prs,
  reviews: m.scout_peer_reviews,
  activeDays: m.scout_peer_activeDays,
  commits: m.scout_peer_commits,
  longestStreak: m.scout_peer_longestStreak
}

const LEVER_TEXT: Record<LeverId, (inputs: { count: string }) => string> = {
  prs: m.scout_lever_prs,
  reviews: m.scout_lever_reviews,
  stars: m.scout_lever_stars,
  followers: m.scout_lever_followers,
  contributions: m.scout_lever_contributions,
  days: m.scout_lever_days
}

const REPO_CHECK_LABELS: Record<RepoCheckId, () => string> = {
  description: m.repo_check_description,
  readme: m.repo_check_readme,
  license: m.repo_check_license,
  homepage: m.repo_check_homepage,
  topics: m.repo_check_topics
}

const leverText = (lever: LeverId, about: number) => LEVER_TEXT[lever]({ count: number(about) })

/**
 * The radar's written summary: three lines, strengths with their figures, then advice. "Show all" opens, under
 * the whole panel, the ways to the next tier, a target per weak stat from the card's own formula and, for the
 * owner, what their repos lack.
 */
export function ScoutNote({
  login,
  archetype,
  stats,
  strong,
  ovr,
  isOwner,
  peers,
  weeklyTotals,
  workStyle,
  aside
}: ScoutNoteProps) {
  const [expanded, setExpanded] = useState(false)
  const note = archetypeNote(archetype, stats)
  // The most telling note on how they work leads the closed note; the rest wait under "Show all".
  const [leadNote, ...moreNotes] = personalNotes(login, weeklyTotals, workStyle)
  // With a personal note the closed note keeps three lines in all: two of the archetype's, at least one advice.
  const strengths = leadNote
    ? note.strengths.slice(0, note.growth.length > 0 ? 1 : 2)
    : note.strengths
  const growth = leadNote ? note.growth.slice(0, 2 - strengths.length) : note.growth
  const hasNote = Boolean(strong) || strengths.length > 0 || growth.length > 0 || Boolean(leadNote)

  const tier = ovr === null ? null : tierPaths(stats, ovr)
  const shortGoals = ovr === null ? [] : statGoals(stats, "short")
  const mediumGoals = ovr === null ? [] : statGoals(stats, "medium")
  const shortOverall = ovr === null ? null : goalsOverall(stats, ovr, shortGoals)
  const overall = ovr === null ? null : goalsOverall(stats, ovr, mediumGoals)
  // A medium-term goal the short term already asks for in full isn't repeated; it still counts in the total.
  const goals = mediumGoals.filter(
    (goal) => !shortGoals.some((item) => item.stat === goal.stat && item.about === goal.about)
  )
  // Asked for as soon as the owner's profile opens, so the list is there when the note opens, without a jump.
  const repoChecks = useQuery({ ...repoChecksQueryOptions(login), enabled: isOwner })
  // The right column: the ways to the next tier when one is near, else the next tier's typical card.
  const side = tier ? "tier" : peers ? "peers" : null
  const extraCount = moreNotes.length + shortGoals.length + goals.length + (side ? 1 : 0)
  const canExpand = hasNote && ovr !== null

  return (
    <div className="surface flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        {hasNote ? (
          <div className="flex min-w-0 flex-col gap-3 text-sm">
            <h2 className="shrink-0 text-sm font-medium">{m.archetype_note()}</h2>
            <ul className="flex flex-col gap-1.5">
              {strong ? (
                <li data-rarity={strong.rarity} className="flex items-start gap-2 font-medium">
                  <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-(--frame-2)" />
                  <span>
                    {strongStatText(strong)}:{" "}
                    <span className="font-mono tabular-nums">{strong.value}</span>
                  </span>
                </li>
              ) : null}
              {leadNote ? (
                <li className="flex items-start gap-2">
                  <Fingerprint aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
                  {personalText(leadNote)}
                </li>
              ) : null}
              {strengths.map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
                  {text}
                </li>
              ))}
              {growth.map((text) => (
                <li key={text} className="flex items-start gap-2 text-muted-foreground">
                  <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
            {canExpand ? (
              <Button
                variant="link"
                size="sm"
                className="h-auto self-start p-0 text-xs text-muted-foreground"
                aria-expanded={expanded}
                aria-controls="scout-note-more"
                onClick={() => {
                  trackFeatureOnce("scout_note_expand")
                  setExpanded((value) => !value)
                }}
              >
                {expanded
                  ? m.scout_note_show_less()
                  : m.scout_note_show_all({ count: Math.max(extraCount, 1) })}
              </Button>
            ) : null}
          </div>
        ) : null}
        {aside}
      </div>
      {expanded ? (
        <div
          id="scout-note-more"
          className={`grid gap-6 border-t pt-4 ${side || isOwner ? "md:grid-cols-2" : ""}`}
        >
          <div className="flex flex-col gap-6">
            {moreNotes.length > 0 ? <PersonalNotesCard notes={moreNotes} /> : null}
            <GoalsCard
              short={{ goals: shortGoals, overall: shortOverall }}
              medium={{ goals, overall }}
            />
          </div>
          {side || isOwner ? (
            <div className="flex flex-col gap-6">
              {side === "tier" && tier ? <TierPathsCard tier={tier} /> : null}
              {side === "peers" && peers ? <PeersCard peers={peers} /> : null}
              {isOwner &&
              repoChecks.data &&
              (repoChecks.data.repos.length > 0 || repoChecks.data.documenterNeed !== null) ? (
                <RepoChecklist report={repoChecks.data} />
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** One note on how the player works, in the page's language. */
function personalText(note: PersonalNote): string {
  switch (note.kind) {
    case "private":
      return note.pct >= 100
        ? m.personal_private_all()
        : m.personal_private({ pct: percent(note.pct) })
    case "tempo": {
      const values = { from: number(note.from), to: number(note.to) }
      if (note.times !== null)
        return m.personal_tempo_times({ ...values, times: number(note.times) })
      return note.direction === "up" ? m.personal_tempo_up(values) : m.personal_tempo_down(values)
    }
    case "focus":
      return m.personal_focus({ pct: percent(note.pct), repo: note.repo })
    case "spread":
      return (note.atLeast ? m.personal_spread_at_least : m.personal_spread)({
        count: number(note.repos)
      })
    case "own":
      return note.pct >= 100 ? m.personal_own_all() : m.personal_own({ pct: percent(note.pct) })
    case "team":
      return note.pct >= 100 ? m.personal_team_all() : m.personal_team({ pct: percent(note.pct) })
  }
}

function PersonalNotesCard({ notes }: { notes: PersonalNote[] }) {
  return (
    <section className="flex flex-col gap-2 text-sm">
      <h3 className="font-medium">{m.personal_title()}</h3>
      <ul className="flex flex-col gap-1.5">
        {notes.map((note) => (
          <li key={note.kind} className="flex items-start gap-2 text-pretty">
            <Fingerprint aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            {personalText(note)}
          </li>
        ))}
      </ul>
    </section>
  )
}

function TierPathsCard({ tier }: { tier: TierPaths }) {
  return (
    <section data-rarity={tier.rarity} className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-0.5">
        <h3 className="font-medium">
          {m.scout_note_tier_title({
            rarity: rarityLabel(tier.rarity),
            from: number(tier.from),
            to: number(tier.to)
          })}
        </h3>
        <p className="text-xs text-muted-foreground">{m.scout_note_tier_caption()}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {tier.paths.map((path) => (
          <li key={path.lever} className="flex items-start gap-2 [&_strong]:text-foreground">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-(--frame-2)" />
            <span className="text-muted-foreground">
              <RichInlineText text={leverText(path.lever, path.about)} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

type GoalGroup = {
  goals: StatGoal[]
  /** The overall rating once every goal in the group is met. */
  overall: { from: number; to: number } | null
}

function GoalsCard({ short, medium }: { short: GoalGroup; medium: GoalGroup }) {
  const empty = short.goals.length === 0 && medium.goals.length === 0
  return (
    <section className="flex flex-col gap-3 text-sm">
      <h3 className="font-medium">{m.scout_note_goals_title()}</h3>
      {empty ? (
        <p className="text-pretty text-muted-foreground">{m.scout_note_goals_empty()}</p>
      ) : null}
      <div className="flex flex-col gap-4 [&>*+*]:border-t [&>*+*]:border-dashed [&>*+*]:pt-4">
        {short.goals.length > 0 ? (
          <GoalList title={m.scout_note_goals_short()} group={short} />
        ) : null}
        {medium.goals.length > 0 ? (
          <GoalList title={m.scout_note_goals_medium()} group={medium} />
        ) : null}
      </div>
    </section>
  )
}

/** "70 → 72": where it stands faint, where it would get to in colour. */
function Change({ from, to }: { from: number; to: number }) {
  return (
    <span className="inline-flex items-baseline gap-1 font-mono text-xs tabular-nums">
      <span className="text-muted-foreground">{number(from)}</span>
      <span aria-hidden className="text-muted-foreground">
        →
      </span>
      <span className="sr-only"> </span>
      <span className="font-semibold text-chart-home">{number(to)}</span>
    </span>
  )
}

function GoalList({ title, group }: { title: string; group: GoalGroup }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h4 className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {title}
        </h4>
        {group.overall ? (
          <p className="flex items-baseline gap-1.5 text-xs text-muted-foreground">
            <span className="italic">{m.scout_note_goals_overall()}</span>
            <Change from={group.overall.from} to={group.overall.to} />
          </p>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2">
        {group.goals.map((goal) => (
          <li key={goal.stat} className="flex flex-col gap-0.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{statLabel(goal.stat)}</span>
              <Change from={goal.from} to={goal.to} />
            </span>
            <span className="text-xs text-pretty text-muted-foreground [&_strong]:text-foreground">
              <RichInlineText text={leverText(goal.lever, goal.about)} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PeersCard({ peers }: { peers: TierPeers }) {
  const range = { min: number(peers.min), max: number(peers.max) }
  const caption = peers.position
    ? m.scout_peers_caption_position({ position: peers.position, ...range })
    : m.scout_peers_caption(range)
  return (
    <section className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-0.5">
        <h3 className="font-medium">{m.scout_peers_title()}</h3>
        <p className="text-xs text-pretty text-muted-foreground">{caption}</p>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <td />
            <th scope="col" className="pb-1 text-end font-normal">
              {m.scout_peers_this()}
            </th>
            <th scope="col" className="pb-1 text-end font-normal">
              {m.scout_peers_average()}
            </th>
          </tr>
        </thead>
        <tbody>
          {peers.rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="py-0.5 text-start font-normal text-muted-foreground">
                {PEER_LABELS[row.key]()}
              </th>
              <td
                className={`py-0.5 text-end font-mono tabular-nums ${row.value >= row.average ? "text-chart-home" : ""}`}
              >
                {number(row.value)}
              </td>
              <td className="py-0.5 text-end font-mono text-muted-foreground tabular-nums">
                {number(row.average)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function RepoChecklist({ report }: { report: RepoReport }) {
  const list = new Intl.ListFormat(getLocale(), { type: "conjunction" })
  return (
    <section className="flex flex-col gap-2 text-sm">
      <div className="flex flex-col gap-0.5">
        <h3 className="font-medium">{m.scout_note_repos_title()}</h3>
        <p className="text-xs text-pretty text-muted-foreground">{m.scout_note_repos_caption()}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {report.repos.map((repo) => (
          <li key={repo.name} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-mono text-xs">{repo.name}</span>
            <span className="text-muted-foreground">
              {m.scout_note_repo_row({
                items: list.format(repo.missing.map((id) => REPO_CHECK_LABELS[id]()))
              })}
            </span>
          </li>
        ))}
      </ul>
      {report.documenterNeed !== null ? (
        <p className="flex items-start gap-2 text-xs text-pretty text-muted-foreground [&_strong]:text-foreground">
          <Sparkles aria-hidden className="mt-0.5 size-3.5 shrink-0 text-chart-home" />
          <span>
            <RichInlineText
              text={m.scout_note_repos_documenter({ count: number(report.documenterNeed) })}
            />
          </span>
        </p>
      ) : null}
    </section>
  )
}
