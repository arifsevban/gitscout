import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { BadgeCheck } from "lucide-react"
import { cn } from "cn"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { companyLeagueQueryOptions } from "@/features/scout/api/league.queries"
import { CompanyJoinBox } from "@/features/scout/components/CompanyJoinBox"
import { CompanyLogo } from "@/features/scout/components/CompanyLogo"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { sameLogin } from "@/features/scout/helpers/same-login"
import type { CompanyMember } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * A company's league: everyone whose GitHub profile names it, highest card first, with no monthly points. The
 * list is the same for everyone; the race among verified members is asked for in the browser, by them only.
 */
export function CompanyLeaguePage({ slug }: { slug: string }) {
  const { data: league } = useSuspenseQuery(companyLeagueQueryOptions(slug))
  const { data: viewer } = useViewer()
  const month = new Intl.DateTimeFormat(getLocale(), {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${league.month}T00:00:00Z`))

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader
        eyebrow={`${m.company_league_eyebrow()} · ${month}`}
        title={
          <span className="flex items-center gap-3">
            <CompanyLogo name={league.name} logo={league.logo} size={40} />
            {league.name}
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <p>
            {m.company_league_meta({
              members: league.members.length,
              verified: league.verified
            })}
          </p>
          {league.org ? (
            <>
              <span aria-hidden className="h-4 w-px bg-border" />
              <a
                href={`https://github.com/${encodeURIComponent(league.org)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <GithubMark className="size-3.5" />
                {m.company_github_link({ name: `@${league.org}` })}
              </a>
            </>
          ) : null}
        </div>
      </PageHeader>

      <CompanyJoinBox league={league} />

      <ol className="surface flex flex-col divide-y overflow-hidden">
        {league.members.map((member) => (
          <MemberRow
            key={member.login}
            member={member}
            isViewer={sameLogin(member.login, viewer?.login)}
          />
        ))}
      </ol>

      <p className="text-xs text-balance text-muted-foreground">{m.company_league_rules()}</p>
    </main>
  )
}

/** A person and their card, without a place number: the order is by rating, not a race. */
function MemberRow({ member, isViewer }: { member: CompanyMember; isViewer: boolean }) {
  const { player, login } = member
  return (
    <li>
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: login }}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset sm:px-4",
          isViewer && "bg-muted/60"
        )}
      >
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          loading="lazy"
          className="size-9 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 items-baseline gap-2">
          <span className="truncate text-sm font-medium">{player.name}</span>
          {player.verified ? (
            <BadgeCheck
              role="img"
              aria-label={m.league_verified_member()}
              className="size-3.5 shrink-0 self-center text-verified"
            />
          ) : null}
          {isViewer ? (
            <span className="shrink-0 text-xs text-muted-foreground">{m.league_you()}</span>
          ) : null}
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
      </Link>
    </li>
  )
}
