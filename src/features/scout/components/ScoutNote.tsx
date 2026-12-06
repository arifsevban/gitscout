import type { ReactNode } from "react"

import { useQuery } from "@tanstack/react-query"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  Fingerprint,
  FolderGit2,
  GitBranch,
  Heart,
  Sparkles,
  Star,
  Trophy
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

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
import {
  bestOwnRepo,
  peerGaps,
  scoutBand,
  starterSteps
} from "@/features/scout/helpers/scout-report"
import type { StarterStep } from "@/features/scout/helpers/scout-report"
import type { StrongStat } from "@/features/scout/helpers/strong-stat"
import type { PeerMetric, TierPeers } from "@/features/scout/helpers/tier-peers"
import type {
  Archetype,
  Stat,
  StatKey,
  TopRepo,
  WorkStyle
} from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ScoutNoteProps = {
  login: string
  archetype: Archetype
  stats: Record<StatKey, Stat>
  /** A bronze or silver card's stat that plays in a higher tier; leads the strengths in that tier's colour. */
  strong?: StrongStat | null
  /** The card's real rating, for the level and the goals; null while it must stay hidden (reveal, special faces). */
  ovr: number | null
  /** The repo checklist is asked for only on the owner's own profile. */
  isOwner: boolean
  /** The last 52 weeks' contributions and the public commits boiled down, for the notes on how they work. */
  weeklyTotals: number[]
  workStyle?: WorkStyle
  /** Last year beside the average card a few points above. */
  peers: TierPeers | null
  topRepos: TopRepo[]
  /** Owned repos with code; zero means the player has no public repo with code yet. */
  repoCount: number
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

/** The notes on how they work that the report's cards don't already show (tempo and own/team are there). */
const NOTE_KINDS = new Set<PersonalNote["kind"]>(["private", "focus", "spread"])
/** The most gap lines the note lists: the weakest stats first, then where near rivals are ahead. */
const MAX_GAPS = 3

/**
 * The scout's written note, always open and dosed by the card's level: strengths for everyone; a top card gets
 * praise and nothing to fix; gold, silver and bronze get their gaps, goals and the near-rivals table; a card
 * under 50 gets a beginner's checklist instead of rankings. The owner also sees what their repos lack.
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
  topRepos,
  repoCount
}: ScoutNoteProps) {
  const band = ovr === null ? null : scoutBand(ovr)
  const note = archetypeNote(archetype, stats)
  const styleNotes = personalNotes(login, weeklyTotals, workStyle).filter((item) =>
    NOTE_KINDS.has(item.kind)
  )
  const coached = band === "gold" || band === "silver" || band === "bronze"

  const growth = coached ? note.growth.slice(0, 2) : []
  // Near rivals are compared on public counts; for someone working mostly in private repos that gap isn't real.
  const mostlyPrivate = styleNotes.some((item) => item.kind === "private")
  const gaps =
    coached && !mostlyPrivate
      ? peerGaps(peers, (band === "bronze" ? MAX_GAPS - 1 : MAX_GAPS) - growth.length)
      : []
  const tier = coached && ovr !== null ? tierPaths(stats, ovr) : null
  const shortGoals = coached ? statGoals(stats, "short") : []
  const mediumGoals = coached ? statGoals(stats, "medium") : []
  const shortOverall = coached && ovr !== null ? goalsOverall(stats, ovr, shortGoals) : null
  const overall = coached && ovr !== null ? goalsOverall(stats, ovr, mediumGoals) : null
  // A medium-term goal the short term already asks for in full isn't repeated; it still counts in the total.
  const goals = mediumGoals.filter(
    (goal) => !shortGoals.some((item) => item.stat === goal.stat && item.about === goal.about)
  )
  const { summary: rep } = stats.rep
  const { summary: con } = stats.con
  const steps =
    band === "starter" || band === "bronze"
      ? starterSteps({
          repoCount,
          activeDays: con.key === "con" ? con.days : 0,
          externalPrs: rep.key === "rep" ? rep.prs : 0
        }).filter(
          (step) => band === "starter" || step.kind === "commits" || step.kind === "community"
        )
      : []
  const best = band === "top" ? bestOwnRepo(topRepos) : null
  // Asked for as soon as the owner's profile opens, so the list is there without a jump.
  const repoChecks = useQuery({ ...repoChecksQueryOptions(login), enabled: isOwner })
  const showChecks =
    isOwner &&
    repoChecks.data &&
    (repoChecks.data.repos.length > 0 || repoChecks.data.documenterNeed !== null)

  const hasStrengths = Boolean(strong) || archetype.strengths.length > 0 || styleNotes.length > 0
  const hasGaps = growth.length > 0 || gaps.length > 0

  return (
    <div className="surface flex flex-col gap-5 p-4">
      <h3 className="text-sm font-medium">{m.archetype_note()}</h3>
      <div className="grid gap-6 md:grid-cols-2">
        {hasStrengths ? (
          <NoteSection title={m.scout_strengths_title()}>
            {strong ? (
              <li data-rarity={strong.rarity} className="flex items-start gap-2 font-medium">
                <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-(--frame-2)" />
                <span>
                  {strongStatText(strong)}:{" "}
                  <span className="font-mono tabular-nums">{strong.value}</span>
                </span>
              </li>
            ) : null}
            {/* The cards above already give the figures; here the strong stats are named with their score. */}
            {archetype.strengths.length > 0 ? (
              <li className="flex flex-wrap gap-1.5">
                {archetype.strengths.map((key) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-md bg-chart-home/10 px-2 py-1 text-xs font-medium text-chart-home"
                  >
                    <Check aria-hidden className="size-3.5" />
                    {statLabel(key)}
                    <span className="font-mono tabular-nums">{stats[key].value}</span>
                  </span>
                ))}
              </li>
            ) : null}
            {styleNotes.map((item) => (
              <li key={item.kind} className="flex items-start gap-2">
                <Fingerprint aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
                {personalText(item)}
              </li>
            ))}
          </NoteSection>
        ) : null}

        {band === "top" ? (
          <NoteSection title={m.scout_praise_title()}>
            <li className="flex items-start gap-2">
              <Trophy aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
              {m.scout_praise_top()}
            </li>
            {best ? (
              <li className="flex items-start gap-2 [&_strong]:font-medium">
                <Star aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
                <span>
                  <RichInlineText
                    text={m.scout_praise_repo({
                      repo: best.fullName.split("/")[1] ?? best.fullName,
                      stars: number(best.stars)
                    })}
                  />
                </span>
              </li>
            ) : null}
          </NoteSection>
        ) : null}

        {coached && (hasGaps || steps.length > 0) ? (
          <div className="flex flex-col gap-5">
            {hasGaps ? (
              <NoteSection title={m.scout_gaps_title()}>
                {growth.map((text) => (
                  <li key={text} className="flex items-start gap-2">
                    <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                    {text}
                  </li>
                ))}
                {gaps.map((row) => (
                  <li key={row.key} className="flex items-start gap-2">
                    <ArrowDownRight
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                    />
                    {m.scout_gap_peer({
                      label: PEER_LABELS[row.key](),
                      value: number(row.value),
                      average: number(row.average)
                    })}
                  </li>
                ))}
              </NoteSection>
            ) : null}
            {steps.length > 0 ? (
              <StepsSection title={m.scout_habits_title()} steps={steps} />
            ) : null}
          </div>
        ) : null}

        {band === "starter" ? (
          <div className={hasStrengths ? undefined : "md:col-span-2"}>
            <StepsSection title={m.scout_starter_title()} steps={steps} />
          </div>
        ) : null}

        {coached ? (
          <>
            <GoalsCard
              short={{ goals: shortGoals, overall: shortOverall }}
              medium={{ goals, overall }}
            />
            {tier || peers ? (
              <div className="flex flex-col gap-6">
                {tier ? <TierPathsCard tier={tier} /> : null}
                {peers ? <PeersCard peers={peers} /> : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      {showChecks ? (
        <div className="border-t pt-4">
          <RepoChecklist report={repoChecks.data} />
        </div>
      ) : null}
    </div>
  )
}

function NoteSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 text-sm">
      <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h4>
      <ul className="flex flex-col gap-1.5 text-pretty">{children}</ul>
    </section>
  )
}

const STEP_ICONS: Record<StarterStep["kind"], LucideIcon> = {
  repo: FolderGit2,
  commits: GitBranch,
  regular: CalendarDays,
  community: Heart
}

function stepText(step: StarterStep): string {
  switch (step.kind) {
    case "repo":
      return step.none ? m.starter_repo_none() : m.starter_repo_more()
    case "commits":
      return m.starter_commits()
    case "regular":
      return step.days === 0
        ? m.starter_regular_none()
        : m.starter_regular({ days: number(step.days) })
    case "community":
      return step.none ? m.starter_community_none() : m.starter_community()
  }
}

function StepsSection({ title, steps }: { title: string; steps: StarterStep[] }) {
  return (
    <NoteSection title={title}>
      {steps.map((step) => {
        const Icon = STEP_ICONS[step.kind]
        return (
          <li key={step.kind} className="flex items-start gap-2 [&_strong]:font-medium">
            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-chart-home" />
            <span>
              <RichInlineText text={stepText(step)} />
            </span>
          </li>
        )
      })}
    </NoteSection>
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
