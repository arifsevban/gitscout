import { useEffect, useRef } from "react"

import { Snowflake } from "lucide-react"

import { useStartGithubLogin } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

/**
 * What a signed-out visitor sees for a moment on the season link: the GitHub sign-in starts by itself and
 * comes back to their own report. The button is there for when the redirect doesn't happen.
 */
export function SeasonSignIn() {
  const signIn = useStartGithubLogin("season", "season")
  const started = useRef(false)

  // Leaving for GitHub is the page's whole job; started once, even when development renders effects twice.
  useEffect(() => {
    if (started.current) return
    started.current = true
    signIn.mutate()
  }, [signIn])

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 px-4 py-20 text-center outline-none"
    >
      <Snowflake aria-hidden className="size-8 text-muted-foreground" />
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        {m.season_entry_title()}
      </h1>
      <p role="status" className="text-sm text-pretty text-muted-foreground">
        {signIn.isError ? m.login_failed() : m.season_entry_redirecting()}
      </p>
      <Button onClick={() => signIn.mutate()} disabled={signIn.isPending}>
        <GithubMark />
        {m.login_continue_github()}
      </Button>
    </main>
  )
}
