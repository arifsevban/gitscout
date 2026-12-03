import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/**
 * Shown while a recap loads, laid out like `SeasonPage`: the title panel beside the card (stacked on phones),
 * then the folded report.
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_20rem] md:gap-x-10">
          <Skeleton className="h-28 rounded-3xl md:col-start-1 md:row-start-1 md:h-120" />
          <Skeleton className="mx-auto h-120 w-80 max-w-full rounded-[28px] md:col-start-2 md:row-start-1" />
        </div>

        <Skeleton className="h-14 w-full" />
      </div>
    </main>
  )
}
