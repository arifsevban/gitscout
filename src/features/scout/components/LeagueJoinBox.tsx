import { toast } from "sonner"

import { avatarSrc } from "@/helpers/avatar-src"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { errorText } from "@/features/scout/helpers/error-text"
import { useJoinLeague } from "@/features/scout/hooks/use-league"
import type { League } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

const AVATARS = 6

/** The invite shown to people outside the league. Signing in only brings them back here; joining is their click. */
export function LeagueJoinBox({ league }: { league: League }) {
  const { data: viewer } = useViewer()
  const signIn = useStartGithubLogin("league_invite", `league:${league.code}`)
  const join = useJoinLeague()
  const owner = league.members.find((member) => member.login === league.ownerLogin)

  return (
    <section
      aria-labelledby="league-join-heading"
      className="surface mx-auto flex w-full max-w-md flex-col items-center gap-5 p-6 text-center"
    >
      <div className="flex -space-x-2">
        {league.members.slice(0, AVATARS).map(({ login, player }) => (
          <img
            key={login}
            src={avatarSrc(player.avatarUrl, 44)}
            alt=""
            width={44}
            height={44}
            className="size-11 rounded-full bg-muted ring-2 ring-card"
          />
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <h2 id="league-join-heading" className="text-2xl font-semibold text-balance">
          {m.league_join_title({ name: league.name })}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">
          {m.league_join_lead({ owner: owner?.player.name ?? league.ownerLogin })}
        </p>
      </div>
      {league.full ? (
        <p className="text-sm font-medium">{m.error_league_full()}</p>
      ) : viewer ? (
        <Button
          className="w-full"
          disabled={join.isPending}
          onClick={() =>
            join.mutate(league.code, { onError: (error) => toast.error(errorText(error)) })
          }
        >
          {m.league_join()}
        </Button>
      ) : (
        <Button
          className="w-full"
          disabled={signIn.isPending || signIn.isSuccess}
          onClick={() =>
            signIn.mutate(undefined, {
              onError: (error) => toast.error(errorText(error, m.login_failed))
            })
          }
        >
          <GithubMark />
          {m.league_join_github()}
        </Button>
      )}
      <p className="text-xs text-balance text-muted-foreground">{m.league_join_privacy()}</p>
    </section>
  )
}
