import {
  BarChart3,
  Clock,
  Eye,
  EyeOff,
  FolderGit2,
  Lock,
  Target,
  UserRound,
  Users
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

import { SESSION } from "@/constants/account.constants"
import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import * as m from "@/paraglide/messages.js"

type Visibility = "public" | "limited" | "you" | "nobody"

type PrivacyRow = {
  id: string
  name: string
  /** What exactly is kept, when the name alone doesn't say it. */
  detail?: string
  why: string
  visibility: Visibility
  who: string
  keep: string
}

type PrivacyGroup = {
  id: string
  title: string
  lead: string
  icon: LucideIcon
  rows: PrivacyRow[]
}

const VISIBILITY: Record<Visibility, { icon: LucideIcon; tone: string }> = {
  public: {
    icon: Eye,
    tone: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-400"
  },
  limited: { icon: Users, tone: "bg-sky-500/10 text-sky-600 ring-sky-500/25 dark:text-sky-400" },
  you: { icon: Lock, tone: "bg-amber-500/10 text-amber-600 ring-amber-500/25 dark:text-amber-400" },
  nobody: { icon: EyeOff, tone: "bg-muted text-muted-foreground ring-border" }
}

const visibilityLabel = (visibility: Visibility): string =>
  ({
    public: m.about_privacy_vis_public,
    limited: m.about_privacy_vis_limited,
    you: m.about_privacy_vis_you,
    nobody: m.about_privacy_vis_nobody
  })[visibility]()

/**
 * Grouped by where the data comes from, so each group answers "did I give this?". Messages are read at render
 * time, so the list follows the current language.
 */
function privacyGroups(): PrivacyGroup[] {
  return [
    {
      id: "github",
      title: m.about_privacy_group_github(),
      lead: m.about_privacy_group_github_lead(),
      icon: FolderGit2,
      rows: [
        {
          id: "github",
          name: m.about_privacy_github_name(),
          detail: m.about_privacy_github(),
          why: m.about_privacy_github_why(),
          visibility: "public",
          who: m.about_privacy_github_who(),
          keep: m.about_privacy_github_keep()
        },
        {
          id: "ai-assist",
          name: m.about_privacy_ai_name(),
          detail: m.about_privacy_ai(),
          why: m.about_privacy_ai_why(),
          visibility: "public",
          who: m.about_privacy_ai_who(),
          keep: m.about_privacy_ai_keep()
        },
        {
          id: "company",
          name: m.about_privacy_company_name(),
          detail: m.about_privacy_company(),
          why: m.about_privacy_company_why(),
          visibility: "public",
          who: m.about_privacy_company_who(),
          keep: m.about_privacy_company_keep()
        }
      ]
    },
    {
      id: "given",
      title: m.about_privacy_group_given(),
      lead: m.about_privacy_group_given_lead(),
      icon: UserRound,
      rows: [
        {
          id: "email",
          name: m.about_privacy_email_name(),
          why: m.about_privacy_email_why(),
          visibility: "nobody",
          who: m.about_privacy_email_who(),
          keep: m.about_privacy_email_keep()
        },
        {
          id: "public-fields",
          name: m.about_privacy_public_fields_name(),
          why: m.about_privacy_public_fields_why(),
          visibility: "public",
          who: m.about_privacy_public_fields_who(),
          keep: m.about_privacy_public_fields_keep()
        },
        {
          id: "private-fields",
          name: m.about_privacy_private_fields_name(),
          why: m.about_privacy_private_fields_why(),
          visibility: "you",
          who: m.about_privacy_private_fields_who(),
          keep: m.about_privacy_private_fields_keep()
        },
        {
          id: "league",
          name: m.about_privacy_league_name(),
          detail: m.about_privacy_league(),
          why: m.about_privacy_league_why(),
          visibility: "limited",
          who: m.about_privacy_league_who({ count: FRIEND_LEAGUE_PUBLIC_MIN }),
          keep: m.about_privacy_league_keep()
        }
      ]
    },
    {
      id: "site",
      title: m.about_privacy_group_site(),
      lead: m.about_privacy_group_site_lead(),
      icon: BarChart3,
      rows: [
        {
          id: "session",
          name: m.about_privacy_session_name(),
          why: m.about_privacy_session_why(),
          visibility: "you",
          who: m.about_privacy_session_who(),
          keep: m.about_privacy_session_keep({ days: SESSION.maxAgeDays })
        },
        {
          id: "ip",
          name: m.about_privacy_ip_name(),
          detail: m.about_privacy_ip(),
          why: m.about_privacy_ip_why(),
          visibility: "nobody",
          who: m.about_privacy_ip_who(),
          keep: m.about_privacy_ip_keep()
        },
        {
          id: "visits",
          name: m.about_privacy_visits_name(),
          why: m.about_privacy_visits_why(),
          visibility: "limited",
          who: m.about_privacy_visits_who(),
          keep: m.about_privacy_visits_keep()
        },
        {
          id: "days",
          name: m.about_privacy_days_name(),
          detail: m.about_privacy_days(),
          why: m.about_privacy_days_why(),
          visibility: "limited",
          who: m.about_privacy_days_who(),
          keep: m.about_privacy_days_keep()
        },
        {
          id: "rating-lookups",
          name: m.about_privacy_lookups_name(),
          detail: m.about_privacy_lookups(),
          why: m.about_privacy_lookups_why(),
          visibility: "limited",
          who: m.about_privacy_lookups_who(),
          keep: m.about_privacy_lookups_keep()
        }
      ]
    }
  ]
}

function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const { icon: Icon, tone } = VISIBILITY[visibility]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        tone
      )}
    >
      <Icon aria-hidden className="size-3" />
      {visibilityLabel(visibility)}
    </span>
  )
}

/** One line under a row: an icon the legend explains, with the same label kept for screen readers. */
function RowLine({ icon: Icon, label, text }: { icon: LucideIcon; label: string; text: string }) {
  return (
    <p className="flex items-start gap-1.5 text-pretty text-foreground/70">
      <Icon aria-hidden className="mt-1 size-3 shrink-0 text-muted-foreground" />
      <span>
        <span className="sr-only">{label}: </span>
        {text}
      </span>
    </p>
  )
}

function PrivacyRowItem({ row }: { row: PrivacyRow }) {
  const label = visibilityLabel(row.visibility)
  return (
    <li className="flex flex-col gap-1 px-4 py-3 text-xs/5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-balance">{row.name}</p>
        <span className="flex">
          <span className="sr-only">{m.about_privacy_col_who()}: </span>
          <VisibilityBadge visibility={row.visibility} />
        </span>
      </div>
      {row.detail ? <p className="text-pretty text-muted-foreground">{row.detail}</p> : null}
      {row.who === label ? null : (
        <RowLine
          icon={VISIBILITY[row.visibility].icon}
          label={m.about_privacy_col_who()}
          text={row.who}
        />
      )}
      <RowLine icon={Target} label={m.about_privacy_col_why()} text={row.why} />
      <RowLine icon={Clock} label={m.about_privacy_col_keep()} text={row.keep} />
    </li>
  )
}

/** Explains the badges and the two row icons once, above the cards. */
function PrivacyLegend() {
  return (
    <div
      aria-hidden
      className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
    >
      <span className="flex flex-wrap items-center gap-1.5">
        {m.about_privacy_col_who()}:
        {(["public", "limited", "you", "nobody"] as const).map((visibility) => (
          <VisibilityBadge key={visibility} visibility={visibility} />
        ))}
      </span>
      <span className="flex items-center gap-1.5">
        <Target className="size-3.5" />
        {m.about_privacy_col_why()}
      </span>
      <span className="flex items-center gap-1.5">
        <Clock className="size-3.5" />
        {m.about_privacy_col_keep()}
      </span>
    </div>
  )
}

/**
 * What Gitscout keeps, in three always-open group cards: each row tells what, who sees it, why and for how long,
 * and a legend above explains the badges and icons.
 */
export function PrivacyGroups() {
  return (
    <div className="flex flex-col gap-4">
      <PrivacyLegend />
      {/* Columns rather than a grid: the cards differ in length, and a grid would leave a gap under the shorter one. */}
      <div className="gap-4 md:columns-2">
        {privacyGroups().map((group) => (
          <section
            key={group.id}
            aria-labelledby={`privacy-${group.id}`}
            className="surface mb-4 break-inside-avoid"
          >
            <header className="flex items-center gap-3 border-b px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                <group.icon aria-hidden className="size-4.5" />
              </span>
              <span className="flex flex-col">
                <h2 id={`privacy-${group.id}`} className="text-sm font-semibold text-balance">
                  {group.title}
                </h2>
                <span className="text-xs text-pretty text-muted-foreground">{group.lead}</span>
              </span>
            </header>
            <ul className="divide-y">
              {group.rows.map((row) => (
                <PrivacyRowItem key={row.id} row={row} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
