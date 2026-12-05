import { Link, useLocation } from "@tanstack/react-router"
import { ChevronDown, Crown, Sparkles, Star } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

const CARD_PAGES = /\/(special-cards|hall-of-fame|github-stars)\/?$/

/** The header's card showcases, grouped the same way as the footer's "Cards" column. */
export function CardsMenu({ className }: { className?: string }) {
  const lang = getLangParam()
  const onCardPage = useLocation({ select: (location) => CARD_PAGES.test(location.pathname) })

  return (
    <DropdownMenu>
      {/* Marked active on any of its pages so the header's bracket cue still shows where you are. */}
      <DropdownMenuTrigger
        data-status={onCardPage ? "active" : undefined}
        className={cn(className, "gap-1")}
      >
        {m.footer_cards()}
        <ChevronDown aria-hidden className="size-3.5 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        <DropdownMenuItem render={<Link to="/{-$lang}/special-cards" params={{ lang }} />}>
          <Sparkles aria-hidden />
          {m.nav_special_cards()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/hall-of-fame" params={{ lang }} />}>
          <Crown aria-hidden />
          {m.nav_hall_of_fame()}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/{-$lang}/github-stars" params={{ lang }} />}>
          <Star aria-hidden />
          {m.nav_github_stars()}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
