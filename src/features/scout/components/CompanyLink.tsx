import { Link } from "@tanstack/react-router"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { CompanyLogo } from "@/features/scout/components/CompanyLogo"
import type { PlayerCompanyLeague } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

/** The player's company as a small link to its league, beside their country on the profile. */
export function CompanyLink({ company }: { company: PlayerCompanyLeague }) {
  return (
    <Link
      to="/{-$lang}/league/c/$slug"
      params={{ lang: getLangParam(), slug: company.slug }}
      aria-label={m.company_link_label({ name: company.name })}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_company_link" })}
      className="inline-flex min-h-6 items-center gap-1.5 rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <CompanyLogo name={company.name} logo={company.logo} size={16} />
      {company.name}
    </Link>
  )
}
