import type { ErrorComponentProps } from "@tanstack/react-router"
import { Link, rootRouteId, useHydrated, useMatch, useRouter } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter()
  const isRoot = useMatch({
    strict: false,
    select: (state) => state.id === rootRouteId
  })
  // A page opened from a link elsewhere has nowhere on the site to go back to; the server can't tell, so the
  // first render shows the home link and the browser switches it after hydration.
  const hydrated = useHydrated()
  const canGoBack = hydrated && !isRoot && router.history.canGoBack()

  console.error(error)

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center outline-none"
    >
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {m.error_title()}
      </h1>
      <p className="max-w-md font-mono text-balance text-muted-foreground">
        {m.error_description()}
      </p>
      <div className="flex gap-3">
        <Button onClick={() => router.invalidate()}>{m.error_retry()}</Button>
        {canGoBack ? (
          <Button variant="outline" onClick={() => router.history.back()}>
            {m.error_go_back()}
          </Button>
        ) : (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/{-$lang}" params={{ lang: getLangParam() }} />}
          >
            {m.go_home()}
          </Button>
        )}
      </div>
    </main>
  )
}
