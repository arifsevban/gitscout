import { BadgeCheck, ListFilter, Star } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { useLeaderboardSearch } from "@/features/scout/hooks/use-leaderboard-search"
import type { LeaderboardFacets } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

type LeaderboardFiltersProps = {
  facets: Pick<LeaderboardFacets, "hasStars" | "hasVerified">
}

/** Öğenin odak stili alt öğelerin hepsini boyar; simge çizgileri beyaza dönmesin diye svg'nin rengini miras alırlar. */
const KEEP_ICON_COLOR = "focus:**:text-inherit"

/**
 * The less used on/off filters (GitHub Star, verified) behind one "More" menu; role, country and language
 * have their own menus. Only options that exist in the table are listed, and nothing renders without any.
 */
export function LeaderboardFilters({ facets }: LeaderboardFiltersProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const { hasStars, hasVerified } = facets
  if (!hasStars && !hasVerified) return null
  const activeCount = (filters.star ? 1 : 0) + (filters.verified ? 1 : 0)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ListFilter aria-hidden />
        {m.filter_more()}
        {activeCount > 0 ? (
          <span className="rounded-sm bg-foreground px-1.5 text-xs text-background">
            {activeCount}
            <span className="sr-only"> {m.filter_selected()}</span>
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44 overscroll-contain">
        {hasStars ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.star}
            onCheckedChange={(checked) => setFilters({ star: checked })}
          >
            <Star aria-hidden className="size-3.5 fill-github-star text-github-star!" />
            {m.github_star()}
          </DropdownMenuCheckboxItem>
        ) : null}
        {hasVerified ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.verified}
            onCheckedChange={(checked) => setFilters({ verified: checked })}
          >
            <BadgeCheck aria-hidden className="size-3.5 text-verified!" />
            {m.filter_verified()}
          </DropdownMenuCheckboxItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
