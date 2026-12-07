import type { ReactNode } from "react"

import { toast } from "sonner"

import { avatarSrc } from "@/helpers/avatar-src"

import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { errorText } from "@/features/scout/helpers/error-text"
import { sameLogin } from "@/features/scout/helpers/same-login"
import {
  useAnswerCompanyRequest,
  useCompanyMembership,
  useLeaveCompanyLeague,
  useRequestCompanyLeague
} from "@/features/scout/hooks/use-league"
import type { CompanyLeague, CompanyMembership } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

const onError = (error: unknown) => toast.error(errorText(error))

/**
 * Where the viewer stands in a company's league, in one line with its one action, and for a verified member
 * the requests waiting for them. Anyone already in can let someone in: there are no ranks.
 */
export function CompanyJoinBox({ league }: { league: CompanyLeague }) {
  const { data: viewer, isPending: isViewerPending } = useViewer()
  const membership = useCompanyMembership(league.slug)

  if (isViewerPending) return <Skeleton className="h-20 w-full max-w-2xl rounded-xl" />
  if (!viewer) return <SignIn league={league} />
  if (membership.isPending) {
    // With no verified member and the viewer not in the table, the answer is already known: no one could
    // take a request, so the GitHub field is the way in. Only the other cases wait for the membership call.
    const listed = league.members.some((member) => sameLogin(member.login, viewer.login))
    if (league.verified === 0 && !listed) {
      return <Bar text={m.company_join_no_approver({ name: league.name })} />
    }
    return <Skeleton className="h-20 w-full max-w-2xl rounded-xl" />
  }
  if (membership.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {m.error_generic()}
      </p>
    )
  }
  return (
    <>
      <Standing league={league} membership={membership.data} />
      {membership.data.requests.length > 0 ? (
        <Requests slug={league.slug} requests={membership.data.requests} />
      ) : null}
    </>
  )
}

/** A plain paragraph with its one action under it; a card here would compete with the table. */
function Bar({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="max-w-2xl text-sm text-pretty text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

function SignIn({ league }: { league: CompanyLeague }) {
  const signIn = useStartGithubLogin("company_league", `company:${league.slug}`)
  // Most people here are in the table already; signing in is worth it for what it adds, said plainly.
  return (
    <Bar
      text={league.verified === 0 ? m.company_join_signed_out_first() : m.company_join_signed_out()}
    >
      <Button
        size="sm"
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
    </Bar>
  )
}

function Standing({
  league,
  membership
}: {
  league: CompanyLeague
  membership: CompanyMembership | undefined
}) {
  const request = useRequestCompanyLeague()
  const leave = useLeaveCompanyLeague()
  const busy = request.isPending || leave.isPending
  const ask = () => request.mutate(league.slug, { onError })
  const quit = () => leave.mutate(league.slug, { onError })

  switch (membership?.state) {
    case "github":
      return (
        <Bar text={m.company_join_github({ name: league.name })}>
          <Button variant="ghost" size="sm" disabled={busy} onClick={quit}>
            {m.company_join_leave()}
          </Button>
        </Bar>
      )
    case "left":
      return (
        <Bar text={m.company_join_left()}>
          <Button variant="outline" size="sm" disabled={busy} onClick={ask}>
            {m.company_join_back()}
          </Button>
        </Bar>
      )
    case "member":
      return (
        <Bar text={m.company_join_member()}>
          <Button variant="ghost" size="sm" disabled={busy} onClick={quit}>
            {m.company_join_leave()}
          </Button>
        </Bar>
      )
    case "pending":
      return (
        <Bar text={m.company_join_pending()}>
          <Button variant="ghost" size="sm" disabled={busy} onClick={quit}>
            {m.company_join_cancel()}
          </Button>
        </Bar>
      )
    default:
      // Nobody verified to answer a request yet: the GitHub field is the only way in, and the request button
      // would wait forever.
      if (league.verified === 0) {
        return <Bar text={m.company_join_no_approver({ name: league.name })} />
      }
      return (
        <Bar text={m.company_join_none()}>
          <Button size="sm" disabled={busy} onClick={ask}>
            {m.company_join_request()}
          </Button>
        </Bar>
      )
  }
}

function Requests({ slug, requests }: { slug: string; requests: CompanyMembership["requests"] }) {
  const answer = useAnswerCompanyRequest()
  return (
    <section aria-labelledby="company-requests-heading" className="surface flex flex-col">
      <h2 id="company-requests-heading" className="border-b px-4 py-3 text-sm font-semibold">
        {m.company_requests_title()}
      </h2>
      <ul className="flex flex-col divide-y">
        {requests.map((person) => (
          <li key={person.login} className="flex items-center gap-3 px-4 py-2.5">
            <img
              src={avatarSrc(person.avatarUrl, 32)}
              alt=""
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full bg-muted"
            />
            <span className="min-w-0 flex-1 truncate font-mono text-sm">@{person.login}</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={answer.isPending}
              onClick={() =>
                answer.mutate({ slug, login: person.login, accept: false }, { onError })
              }
            >
              {m.company_request_reject()}
            </Button>
            <Button
              size="sm"
              disabled={answer.isPending}
              onClick={() =>
                answer.mutate({ slug, login: person.login, accept: true }, { onError })
              }
            >
              {m.company_request_accept()}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
