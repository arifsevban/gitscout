import { Skeleton } from "@/components/ui/skeleton"
import * as m from "@/paraglide/messages.js"

/** One side's label and search box. */
function SearchSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-full" />
    </div>
  )
}

/** Shown while the duel picker loads; same layout as `DuelPicker` before a pick. */
export function DuelPickerSkeleton() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <p role="status" className="sr-only">
        {m.page_loading()}
      </p>

      <div aria-hidden className="flex flex-col items-center gap-3">
        <div className="flex flex-col items-center gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-80 max-w-full sm:h-10" />
        </div>
        <Skeleton className="h-5 w-[32rem] max-w-full" />
      </div>

      <div aria-hidden className="flex flex-col gap-4">
        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[20rem_8rem_20rem] lg:justify-center lg:gap-4">
          <SearchSkeleton />
          <div className="flex justify-center max-lg:hidden">
            <Skeleton className="size-9 rounded-md" />
          </div>
          <SearchSkeleton />
        </div>
        <div className="mt-2 flex flex-col items-center gap-3">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-5 w-72 max-w-full" />
        </div>
      </div>

      <div aria-hidden className="mx-auto flex w-full max-w-240 flex-col gap-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-40 rounded-xl" />
          ))}
        </div>
      </div>
    </main>
  )
}
