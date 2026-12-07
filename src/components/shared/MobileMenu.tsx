import { useState } from "react"

import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Crown, Languages, Menu, Sparkles, Star } from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { trackEvent, trackFeatureOnce } from "@/lib/analytics"
import { repoStarsQueryOptions } from "@/lib/repo-stars.queries"
import { getLangParam } from "@/helpers/localized-url"

import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import * as m from "@/paraglide/messages.js"
import { getLocale, setLocale } from "@/paraglide/runtime.js"

const mainLinkClass =
  "flex min-h-12 items-center gap-3 rounded-lg px-3 font-mono text-base text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:bg-muted"

const secondaryLinkClass =
  "flex min-h-11 items-center gap-3 rounded-lg px-3 font-mono text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:bg-muted data-[status=active]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0"

const toolClass =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-3 font-mono text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"

/**
 * The header's links on narrow screens, in a sheet that rises from the bottom: the main pages first, then the card
 * showcases, then language and GitHub. The bar itself keeps only the logo, the account button and this trigger.
 */
export function MobileMenu() {
  const lang = getLangParam()
  const next = getLocale() === "tr" ? "en" : "tr"
  const { data: stars } = useQuery(repoStarsQueryOptions())
  const [open, setOpen] = useState(false)
  // A link keeps the page behind the sheet, so the sheet closes itself once one is chosen.
  const close = () => setOpen(false)

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      <DrawerTrigger className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2 font-mono text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring">
        <Menu aria-hidden className="size-4" />
        {m.nav_menu()}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerTitle className="sr-only">{m.nav_label()}</DrawerTitle>
        <nav
          aria-label={m.nav_label()}
          className="flex flex-col gap-4 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex flex-col gap-1">
            <SeasonNavLink onClick={close} className={mainLinkClass}>
              {m.nav_season()}
            </SeasonNavLink>
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang }}
              onClick={close}
              className={mainLinkClass}
            >
              {m.nav_leaderboard()}
            </Link>
            <Link to="/{-$lang}/vs" params={{ lang }} onClick={close} className={mainLinkClass}>
              {m.nav_duel()}
            </Link>
            <Link to="/{-$lang}/league" params={{ lang }} onClick={close} className={mainLinkClass}>
              {m.nav_league()}
            </Link>
          </div>
          <div className="flex flex-col gap-1 border-t pt-4">
            <Link
              to="/{-$lang}/special-cards"
              params={{ lang }}
              onClick={close}
              className={secondaryLinkClass}
            >
              <Sparkles aria-hidden />
              {m.nav_special_cards()}
            </Link>
            <Link
              to="/{-$lang}/hall-of-fame"
              params={{ lang }}
              onClick={close}
              className={secondaryLinkClass}
            >
              <Crown aria-hidden />
              {m.nav_hall_of_fame()}
            </Link>
            <Link
              to="/{-$lang}/github-stars"
              params={{ lang }}
              onClick={close}
              className={secondaryLinkClass}
            >
              <Star aria-hidden />
              {m.nav_github_stars()}
            </Link>
          </div>
          <div className="flex gap-2 border-t pt-4">
            <button
              type="button"
              lang={next}
              onClick={() => {
                trackFeatureOnce("language_switch")
                void setLocale(next)
              }}
              className={toolClass}
            >
              <Languages aria-hidden className="size-4" />
              {m.language_switch()}
            </button>
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent({ name: "github_star_clicked", placement: "header" })}
              className={toolClass}
            >
              {/* The visible "GitHub" keeps the button on one line; the full label stays for screen readers. */}
              <Star aria-hidden className="size-4 fill-github-star text-github-star" />
              <span aria-hidden>GitHub</span>
              <span className="sr-only">{m.github_star_button()}</span>
              {typeof stars === "number" ? (
                <span className="tabular-nums">{stars.toLocaleString(getLocale())}</span>
              ) : null}
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
          </div>
        </nav>
      </DrawerContent>
    </Drawer>
  )
}
