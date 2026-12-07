import { Skeleton } from "@/components/ui/skeleton"
import { PageSkeleton } from "@/features/scout/components/PageSkeleton"

const ROWS = 8

/** The league pages while their table loads: a title, a line under it and the rows. */
export function LeagueBoardSkeleton() {
  return (
    <PageSkeleton className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-20 outline-none sm:px-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      <div className="surface flex flex-col divide-y overflow-hidden">
        {Array.from({ length: ROWS }, (_, index) => (
          <div key={index} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="h-4 w-5" />
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-10" />
          </div>
        ))}
      </div>
    </PageSkeleton>
  )
}
