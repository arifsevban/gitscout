import { Link } from "@tanstack/react-router"
import { Snowflake } from "lucide-react"
import { cn } from "cn"

import { getLangParam } from "@/helpers/localized-url"

import { AccountButton } from "@/components/shared/AccountButton"
import { GithubStarButton } from "@/components/shared/GithubStarButton"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { MobileMenu } from "@/components/shared/MobileMenu"
import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import * as m from "@/paraglide/messages.js"

const navLinkClass =
  "inline-flex min-h-6 items-center rounded-sm font-mono whitespace-nowrap text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:text-foreground site-nav-link"

export function SiteHeader() {
  const lang = getLangParam()

  return (
    <header>
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link
          to="/{-$lang}"
          params={{ lang }}
          lang="en"
          className="rounded-sm font-mono text-sm font-bold tracking-wide uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:text-xl"
        >
          Gitscout
        </Link>
        <nav
          aria-label={m.nav_label()}
          className="flex items-center gap-3 min-[360px]:gap-4 lg:gap-5"
        >
          {/* The season leads while it runs, in the same colour as the rest; on phones it shrinks to its snowflake so the bar never overflows. */}
          <SeasonNavLink className={cn(navLinkClass, "gap-1.5")}>
            <Snowflake aria-hidden className="size-4 shrink-0" />
            <span className="max-sm:sr-only">{m.nav_season()}</span>
            {/* December only: a still badge, no motion, so it never competes with the page. */}
            <span className="rounded-full bg-primary px-1.5 py-px font-sans text-[10px] leading-4 font-semibold text-primary-foreground max-sm:sr-only">
              {m.nav_new()}
            </span>
          </SeasonNavLink>
          <Link to="/{-$lang}/leaderboard" params={{ lang }} className={navLinkClass}>
            {m.nav_leaderboard()}
          </Link>
          <Link to="/{-$lang}/vs" params={{ lang }} className={navLinkClass}>
            {m.nav_duel()}
          </Link>
          <Link
            to="/{-$lang}/league"
            params={{ lang }}
            className={cn(navLinkClass, "max-md:hidden")}
          >
            {m.nav_league()}
          </Link>
          {/* Below md the main links stay visible; secondary items move into one menu. */}
          <Link
            to="/{-$lang}/special-cards"
            params={{ lang }}
            className={cn(navLinkClass, "max-md:hidden")}
          >
            {m.nav_special_cards()}
          </Link>
          <div className="flex items-center gap-4 max-md:hidden lg:gap-5">
            <LanguageSwitcher />
            <GithubStarButton />
            <AccountButton />
          </div>
          <div className="md:hidden">
            <MobileMenu />
          </div>
        </nav>
      </div>
    </header>
  )
}
