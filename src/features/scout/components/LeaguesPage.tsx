import { useEffect, useState } from "react"

import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ChevronRight, Plus, Trophy } from "lucide-react"
import { toast } from "sonner"

import { LEAGUE_LIMITS } from "@/constants/league.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useHintedSignedIn } from "@/hooks/use-signed-in-hint"
import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { leagueQueryOptions } from "@/features/scout/api/league.queries"
import { LeagueDraftRow } from "@/features/scout/components/LeagueDraftRow"
import { LeagueForm } from "@/features/scout/components/LeagueForm"
import { LeagueSnapshot } from "@/features/scout/components/LeagueSnapshot"
import { LeagueStory } from "@/features/scout/components/LeagueStory"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { errorText } from "@/features/scout/helpers/error-text"
import { readLastLeague, rememberLastLeague } from "@/features/scout/helpers/last-league"
import { useMyLeagues } from "@/features/scout/hooks/use-league"
import type { MyLeague } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

/** The person's own leagues and the form for a new one. */
export function LeaguesPage() {
  const { data: viewer, isPending } = useViewer()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <div className="grid w-full items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <PageHeader title={m.league_title()}>
            <p className="max-w-md text-balance text-muted-foreground">{m.league_lead()}</p>
          </PageHeader>
          {isPending ? (
            <Skeleton className="h-44 w-full rounded-xl" />
          ) : viewer ? (
            <MyLeagues />
          ) : (
            <SignIn />
          )}
        </div>
        <LeagueAside />
      </div>
    </main>
  )
}

/**
 * Beside the list: the person's first league as it stands, or for anyone without one the made-up story
 * of how a league works. A signed-in person never sees the story start and then jump to their league:
 * until the answer is known they see a placeholder, while a visitor whose last visit ended signed out
 * gets the story at once. The league shown last time is asked for alongside the list, so its table is
 * usually ready when the list says which league to show.
 */
function LeagueAside() {
  const { data: viewer, isPending: isViewerPending } = useViewer()
  const { data: leagues, isPending: isLeaguesPending } = useMyLeagues()
  const hinted = useHintedSignedIn()
  const [lastCode] = useState(readLastLeague)
  useQuery({ ...leagueQueryOptions(lastCode ?? ""), enabled: Boolean(lastCode) && hinted === true })

  const first = leagues?.[0]
  useEffect(() => {
    if (leagues) rememberLastLeague(leagues[0]?.code ?? null)
  }, [leagues])

  // Leagues only come back for a signed-in person, so the table can show before the session answers.
  if (first) {
    return (
      <LeagueSnapshot code={first.code} viewerLogin={viewer?.login ?? ""} className="mx-auto" />
    )
  }
  const isSignedOut = isViewerPending ? hinted === false : !viewer
  // The list answered (with no league, or with an error), or nobody is signed in: the story.
  if (isSignedOut || !isLeaguesPending) return <LeagueStory className="mx-auto" />
  return <Skeleton className="mx-auto h-72 w-full max-w-sm rounded-xl" />
}

function SignIn() {
  const signIn = useStartGithubLogin("league", "league")
  return (
    <section className="surface flex flex-col gap-4 p-6">
      <p className="text-sm text-balance text-muted-foreground">{m.league_sign_in()}</p>
      <Button
        disabled={signIn.isPending || signIn.isSuccess}
        onClick={() =>
          signIn.mutate(undefined, {
            onError: (error) => toast.error(errorText(error, m.login_failed))
          })
        }
      >
        <GithubMark />
        {m.login_continue_github()}
      </Button>
    </section>
  )
}

function MyLeagues() {
  const { data: leagues, isPending, isError } = useMyLeagues()
  const [isDrafting, setIsDrafting] = useState(false)
  const lang = getLangParam()
  if (isPending) return <Skeleton className="h-44 w-full rounded-xl" />
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {m.error_generic()}
      </p>
    )
  }

  // Without a league the form is the page's point; with one, the person comes to see their leagues.
  if (leagues.length === 0) {
    return (
      <section aria-labelledby="league-create-heading" className="surface flex flex-col gap-4 p-6">
        <div className="flex flex-col gap-1">
          <h2 id="league-create-heading" className="text-lg font-semibold">
            {m.league_create_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">{m.league_create_hint()}</p>
        </div>
        <LeagueForm />
        <LimitsNote />
      </section>
    )
  }

  const canCreate = leagues.length < LEAGUE_LIMITS.perAccount
  // One league already shows in full beside this column, so the list only appears from the second on
  // (or while a new one is being named).
  const showList = leagues.length > 1 || isDrafting

  return (
    <div className="flex flex-col gap-4">
      {showList ? (
        <ul className="surface flex flex-col divide-y overflow-hidden">
          {leagues.length > 1
            ? leagues.map((league) => (
                <li key={league.code}>
                  <Link
                    to="/{-$lang}/league/$code"
                    params={{ lang, code: league.code }}
                    className="flex items-center gap-3 px-4 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                  >
                    <Trophy aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate font-medium">{league.name}</span>
                    <LeagueFaces league={league} />
                    <span className="text-sm text-muted-foreground max-sm:sr-only">
                      {m.league_members({ count: league.members })}
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))
            : null}
          {isDrafting ? <LeagueDraftRow onClose={() => setIsDrafting(false)} /> : null}
        </ul>
      ) : null}
      {!canCreate ? (
        <p className="text-sm text-muted-foreground">{m.error_league_too_many()}</p>
      ) : isDrafting ? (
        <LimitsNote />
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setIsDrafting(true)}
        >
          <Plus aria-hidden />
          {m.league_create_title()}
        </Button>
      )}
    </div>
  )
}

/** The first members' avatars, overlapping, with a count of the rest. */
function LeagueFaces({ league }: { league: MyLeague }) {
  const rest = league.members - league.faces.length
  return (
    <span aria-hidden className="flex shrink-0 items-center -space-x-2">
      {league.faces.map((face) => (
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
      {rest > 0 ? (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1 text-[0.6875rem] font-medium text-muted-foreground tabular-nums ring-2 ring-card">
          +{rest}
        </span>
      ) : null}
    </span>
  )
}

function LimitsNote() {
  return (
    <p className="text-xs text-balance text-muted-foreground">
      {m.league_limits({ members: LEAGUE_LIMITS.members, leagues: LEAGUE_LIMITS.perAccount })}
    </p>
  )
}
