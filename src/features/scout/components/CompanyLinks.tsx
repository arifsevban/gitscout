import { Link } from "@tanstack/react-router"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { CompanyLogo } from "@/features/scout/components/CompanyLogo"
import type { ProfileCompany } from "@/features/scout/types/league.types"
import * as m from "@/paraglide/messages.js"

const LINK_CLASS =
  "inline-flex min-h-6 items-center gap-1.5 rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"

/**
 * The companies on the player's GitHub profile, beside their country. One with a league links to it; the rest
 * link to the company's GitHub account, and a plain name without one is only text.
 */
export function CompanyLinks({ companies }: { companies: readonly ProfileCompany[] }) {
  return (
    <ul
      aria-label={m.company_links_label()}
      className="flex flex-wrap items-center gap-x-3 gap-y-1"
    >
      {companies.map((company) => (
        <li key={company.slug ?? company.org ?? company.name}>
          <CompanyItem company={company} />
        </li>
      ))}
    </ul>
  )
}

function CompanyItem({ company }: { company: ProfileCompany }) {
  const content = (
    <>
      <CompanyLogo name={company.name} logo={company.logo} size={16} />
      {company.name}
    </>
  )
  if (company.slug) {
    return (
      <Link
        to="/{-$lang}/league/c/$slug"
        params={{ lang: getLangParam(), slug: company.slug }}
        aria-label={m.company_link_label({ name: company.name })}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_company_link" })}
        className={LINK_CLASS}
      >
        {content}
      </Link>
    )
  }
  if (company.org) {
    return (
      <a
        href={`https://github.com/${encodeURIComponent(company.org)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={m.company_github_link({ name: company.name })}
        className={LINK_CLASS}
      >
        {content}
      </a>
    )
  }
  return (
    <span className="inline-flex min-h-6 items-center gap-1.5 text-xs text-muted-foreground">
      {content}
    </span>
  )
}
