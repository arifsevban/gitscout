import { useEffect, useState } from "react"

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

/** Whether the page has scrolled away from the top, so the header can lay its ground over the content. */
function usePageScrolled() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  return scrolled
}

export function SiteHeader() {
  const lang = getLangParam()
  const scrolled = usePageScrolled()

  return (
    // At the top a ground-coloured fade darkens the hero's top light behind the links and melts into it; once the
    // page scrolls the header takes a solid ground so the links read over the content.
    <header
      data-scrolled={scrolled || undefined}
      className="sticky top-0 z-30 border-b border-transparent transition-colors duration-200 not-data-scrolled:bg-linear-to-b not-data-scrolled:from-background not-data-scrolled:via-background/70 not-data-scrolled:to-transparent data-scrolled:border-border data-scrolled:bg-background/85 data-scrolled:backdrop-blur-md"
    >
      <div className="mx-auto flex h-(--site-header-h) w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* On phones the menu opens from the left edge of the bar, before the logo. */}
        <div className="relative z-10 md:hidden">
          <MobileMenu />
        </div>
        <Link
          to="/{-$lang}"
          params={{ lang }}
          lang="en"
          className="relative z-10 inline-flex items-center gap-2 rounded-sm font-mono text-base font-bold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:gap-2.5 sm:text-xl"
        >
          <img src="/logo-flat.svg" alt="" width={28} height={28} className="size-6 sm:size-7" />
          <span className="max-sm:sr-only">Gitscout</span>
        </Link>
        <nav
          aria-label={m.nav_label()}
          className="relative z-10 flex flex-1 items-center md:ml-4 lg:ml-6"
        >
          {/* Below md the links move into the bottom sheet; the bar keeps the menu, the logo and the tools. */}
          <div className="hidden items-center gap-4 md:flex lg:gap-5">
            {/* The season leads while it runs, in the same colour as the rest. */}
            <SeasonNavLink className={cn(navLinkClass, "gap-1.5")}>
              <Snowflake aria-hidden className="size-4 shrink-0" />
              {m.nav_season()}
            </SeasonNavLink>
            <Link to="/{-$lang}/leaderboard" params={{ lang }} className={navLinkClass}>
              {m.nav_leaderboard()}
            </Link>
            <Link to="/{-$lang}/vs" params={{ lang }} className={navLinkClass}>
              {m.nav_duel()}
            </Link>
            <Link to="/{-$lang}/league" params={{ lang }} className={navLinkClass}>
              {m.nav_league()}
            </Link>
          </div>
          {/* Content links sit by the logo; the tools are pushed to the right edge. */}
          <div className="ml-auto flex items-center gap-3 md:gap-4 lg:gap-5">
            <LanguageSwitcher />
            <GithubStarButton />
            <AccountButton />
          </div>
        </nav>
      </div>
    </header>
  )
}
