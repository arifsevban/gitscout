import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/**
 * Shown while a season report loads, laid out like `SeasonPage`: the title, the card and its buttons in one
 * centred column, then the folded report. Nothing shifts when it arrives.
 */
export function SeasonPageSkeleton() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      aria-busy="true"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      <p role="status" className="sr-only">
        {m.player_loading()}
      </p>

      <div aria-hidden className="flex flex-col gap-6">
        <Skeleton className="h-7 w-32" />

        <div className="flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-120 w-80 max-w-full rounded-[28px]" />
          <div className="flex w-full max-w-80 flex-col gap-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-9" />
            <Skeleton className="mx-auto h-6 w-36" />
          </div>
        </div>

        <Skeleton className="mx-auto h-14 w-full max-w-3xl" />
      </div>
    </main>
  )
}
