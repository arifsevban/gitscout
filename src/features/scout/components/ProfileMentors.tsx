import { Link } from "@tanstack/react-router"
import { UserRound } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import {
  SUGGESTION_BUTTON,
  SUGGESTION_FOCUS_RING,
  SUGGESTION_ROW,
  SuggestionCard
} from "@/features/scout/components/SuggestionCard"
import { statLabel } from "@/features/scout/helpers/player-text"
import type { SeasonMentor, SeasonMentors } from "@/features/scout/helpers/season-mentors"
import type { StatKey } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type ProfileMentorsProps = {
  /** The profile's own scores, quoted when the names were picked for its gaps. */
  stats: Record<StatKey, { value: number }>
  mentors: SeasonMentors
}

/**
 * The recap's people to learn from, under the similar developers: the same names, each with why they were
 * picked (the languages both write, and the strengths they share or their scores in the card's gaps).
 */
export function ProfileMentors({ stats, mentors }: ProfileMentorsProps) {
  if (mentors.list.length === 0) return null
  const lang = getLangParam()
  const list = new Intl.ListFormat(getLocale(), { type: "conjunction" })
  const percent = new Intl.NumberFormat(getLocale(), { style: "percent" })
  const gapScores = list.format(
    mentors.gaps.map((stat) => `${statLabel(stat)} (${stats[stat].value})`)
  )

  return (
    <section aria-labelledby="mentors-heading" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="mentors-heading" className="text-xl font-semibold">
          {m.profile_mentors_title()}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">
          {mentors.gaps.length > 0
            ? m.profile_mentors_gaps_text({ gaps: gapScores })
            : m.profile_mentors_text()}
        </p>
      </div>
      <ul className={SUGGESTION_ROW}>
        {mentors.list.map((mentor) => (
          <SuggestionCard
            key={mentor.player.login}
            player={mentor.player}
            showLogin={false}
            action={
              <>
                <Link
                  to="/{-$lang}/u/$username"
                  params={{ lang, username: mentor.player.login }}
                  aria-label={m.profile_mentors_view({ login: mentor.player.login })}
                  className={cn(SUGGESTION_BUTTON, "min-w-0 flex-1", SUGGESTION_FOCUS_RING)}
                >
                  <UserRound aria-hidden className="size-4 shrink-0" />
                  <span className="truncate">@{mentor.player.login}</span>
                </Link>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {m.profile_mentors_match({ percent: percent.format(mentor.match) })}
                </span>
              </>
            }
          >
            <MentorReason mentor={mentor} gaps={mentors.gaps} />
          </SuggestionCard>
        ))}
      </ul>
    </section>
  )
}

/** Why this person: the languages both write, then their gap scores or the strengths both share. */
function MentorReason({ mentor, gaps }: { mentor: SeasonMentor; gaps: StatKey[] }) {
  const strengths = new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(
    mentor.sharedStrengths.map((key) => statLabel(key))
  )
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {mentor.shared.length > 0 ? (
        <ul aria-label={m.profile_mentors_languages()} className="flex min-w-0 flex-wrap gap-1">
          {mentor.shared.map((language) => (
            <li
              key={language}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap"
            >
              <LanguageIcon name={language} className="size-3.5 text-[8px]" />
              {language}
            </li>
          ))}
        </ul>
      ) : null}
      {gaps.length > 0 ? (
        <p className="truncate text-xs text-muted-foreground">
          {gaps.map((stat) => `${statLabel(stat)} ${mentor.player.stats[stat].value}`).join(" · ")}
        </p>
      ) : mentor.sharedStrengths.length > 0 ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {m.profile_mentors_strengths({ stats: strengths })}
        </p>
      ) : null}
    </div>
  )
}
