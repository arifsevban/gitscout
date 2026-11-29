import { Link } from "@tanstack/react-router"
import { ChevronRight, Users } from "lucide-react"
import { toast } from "sonner"

import { LEAGUE_LIMITS } from "@/constants/league.constants"

import { getLangParam } from "@/helpers/localized-url"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LeagueForm } from "@/features/scout/components/LeagueForm"
import { PageHeader } from "@/features/scout/components/PageHeader"
import { useMyLeagues } from "@/features/scout/hooks/use-league"
import * as m from "@/paraglide/messages.js"

/** The person's own leagues and the form for a new one. */
export function LeaguesPage() {
  const { data: viewer, isPending } = useViewer()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.league_title()}>
        <p className="text-pretty text-muted-foreground">{m.league_lead()}</p>
      </PageHeader>
      {isPending ? (
        <Skeleton className="h-44 w-full rounded-xl" />
      ) : viewer ? (
        <MyLeagues />
      ) : (
        <SignIn />
      )}
    </main>
  )
}

function SignIn() {
  const signIn = useStartGithubLogin("league")
  return (
    <section className="surface flex flex-col gap-4 p-6">
      <p className="text-sm text-pretty text-muted-foreground">{m.league_sign_in()}</p>
      <Button
        disabled={signIn.isPending || signIn.isSuccess}
        onClick={() => signIn.mutate(undefined, { onError: () => toast.error(m.login_failed()) })}
      >
        <GithubMark />
        {m.login_continue_github()}
      </Button>
    </section>
  )
}

function MyLeagues() {
  const { data: leagues, isPending, isError } = useMyLeagues()
  const lang = getLangParam()
  if (isPending) return <Skeleton className="h-44 w-full rounded-xl" />
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {m.error_generic()}
      </p>
    )
  }

  return (
    <>
      {leagues.length > 0 ? (
        <ul className="surface flex flex-col divide-y overflow-hidden">
          {leagues.map((league) => (
            <li key={league.code}>
              <Link
                to="/{-$lang}/league/$code"
                params={{ lang, code: league.code }}
                className="flex items-center gap-3 px-4 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <Users aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate font-medium">{league.name}</span>
                <span className="text-sm text-muted-foreground">
                  {m.league_members({ count: league.members })}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {leagues.length < LEAGUE_LIMITS.perAccount ? (
        <section
          aria-labelledby="league-create-heading"
          className="surface flex flex-col gap-4 p-6"
        >
          <h2 id="league-create-heading" className="text-lg font-semibold">
            {m.league_create_title()}
          </h2>
          <LeagueForm />
          <p className="text-xs text-muted-foreground">
            {m.league_limits({ members: LEAGUE_LIMITS.members, leagues: LEAGUE_LIMITS.perAccount })}
          </p>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">{m.error_league_too_many()}</p>
      )}
    </>
  )
}
