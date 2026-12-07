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

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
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

function PrivacyRowItem({ row }: { row: PrivacyRow }) {
  const label = visibilityLabel(row.visibility)
  const { icon: VisibilityIcon, tone } = VISIBILITY[row.visibility]
  return (
    <li className="flex flex-col gap-1 py-3.5 text-xs/5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-balance">{row.name}</p>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-medium whitespace-nowrap ring-1 ring-inset",
            tone
          )}
        >
          <span className="sr-only">{m.about_privacy_col_who()}: </span>
          <VisibilityIcon aria-hidden className="size-3" />
          {label}
        </span>
      </div>
      {row.detail ? <p className="text-pretty text-muted-foreground">{row.detail}</p> : null}
      <p className="flex items-start gap-1.5 text-pretty text-foreground/70">
        <Target aria-hidden className="mt-1 size-3 shrink-0" />
        <span>
          <span className="sr-only">{m.about_privacy_col_why()}: </span>
          {row.why}
        </span>
      </p>
      {row.who === label ? null : (
        <p className="flex items-start gap-1.5 text-pretty text-foreground/70">
          <VisibilityIcon aria-hidden className="mt-1 size-3 shrink-0" />
          {row.who}
        </p>
      )}
      <p className="flex items-start gap-1.5 text-pretty text-foreground/70">
        <Clock aria-hidden className="mt-1 size-3 shrink-0" />
        <span>
          <span className="sr-only">{m.about_privacy_col_keep()}: </span>
          {row.keep}
        </span>
      </p>
    </li>
  )
}

/**
 * What Gitscout keeps, as closed group cards in a two-column grid so the page stays short; each row still tells
 * what, why, who sees it and for how long.
 */
export function PrivacyGroups() {
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      {privacyGroups().map((group) => (
        <Accordion key={group.id} className="surface px-4">
          <AccordionItem value={group.id}>
            <AccordionTrigger className="items-center gap-3 hover:no-underline">
              <span className="flex flex-1 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                  <group.icon aria-hidden className="size-4.5" />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-balance">{group.title}</span>
                  <span className="text-xs font-normal text-pretty text-muted-foreground">
                    {group.lead}
                  </span>
                </span>
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {group.rows.length}
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-1 [&_p:not(:last-child)]:mb-0">
              <ul className="divide-y border-t">
                {group.rows.map((row) => (
                  <PrivacyRowItem key={row.id} row={row} />
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      ))}
    </div>
  )
}
