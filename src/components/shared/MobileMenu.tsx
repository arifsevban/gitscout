import { useState } from "react"

import { Link } from "@tanstack/react-router"
import { Menu } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"

import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import * as m from "@/paraglide/messages.js"

// The header's own link look: mono, muted until hovered, the active page in brackets (`site-nav-link`).
const linkClass =
  "site-nav-link inline-flex min-h-10 items-center self-start rounded-sm font-mono text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:text-foreground"

/**
 * The header's links on narrow screens, in a sheet that rises from the bottom: the main pages, then a few explore
 * pages from the footer. Card showcases stay in the footer; language and GitHub sit in the bar.
 */
export function MobileMenu() {
  const lang = getLangParam()
  const [open, setOpen] = useState(false)
  // A link keeps the page behind the sheet, so the sheet closes itself once one is chosen.
  const close = () => setOpen(false)

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      <DrawerTrigger className="inline-flex min-h-6 items-center gap-1.5 rounded-sm font-mono text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:text-foreground">
        <Menu aria-hidden className="size-4" />
        {m.nav_menu()}
      </DrawerTrigger>
      <DrawerContent className="bg-background">
        <DrawerTitle className="sr-only">{m.nav_label()}</DrawerTitle>
        <nav
          aria-label={m.nav_label()}
          className="flex flex-col gap-3 overflow-y-auto px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex flex-col">
            <SeasonNavLink onClick={close} className={linkClass}>
              {m.nav_season()}
            </SeasonNavLink>
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang }}
              onClick={close}
              className={linkClass}
            >
              {m.nav_leaderboard()}
            </Link>
            <Link to="/{-$lang}/vs" params={{ lang }} onClick={close} className={linkClass}>
              {m.nav_duel()}
            </Link>
            <Link to="/{-$lang}/league" params={{ lang }} onClick={close} className={linkClass}>
              {m.nav_league()}
            </Link>
          </div>
          <div className="flex flex-col border-t pt-3">
            <Link to="/{-$lang}/top" params={{ lang }} onClick={close} className={linkClass}>
              {m.footer_top_hub()}
            </Link>
            <Link to="/{-$lang}/risers" params={{ lang }} onClick={close} className={linkClass}>
              {m.nav_risers()}
            </Link>
            <Link to="/{-$lang}/about" params={{ lang }} onClick={close} className={linkClass}>
              {m.nav_about()}
            </Link>
          </div>
        </nav>
      </DrawerContent>
    </Drawer>
  )
}
