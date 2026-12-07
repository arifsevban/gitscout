import { SESSION } from "@/constants/account.constants"
import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import * as m from "@/paraglide/messages.js"

type PrivacyRow = { id: string; data: string; why: string; who: string; keep: string }

/** Messages are read here, at render time, so the table follows the current language. */
function privacyRows(): PrivacyRow[] {
  return [
    {
      id: "github",
      data: m.about_privacy_github(),
      why: m.about_privacy_github_why(),
      who: m.about_privacy_github_who(),
      keep: m.about_privacy_github_keep()
    },
    {
      id: "email",
      data: m.about_privacy_email(),
      why: m.about_privacy_email_why(),
      who: m.about_privacy_email_who(),
      keep: m.about_privacy_email_keep()
    },
    {
      id: "public-fields",
      data: m.about_privacy_public_fields(),
      why: m.about_privacy_public_fields_why(),
      who: m.about_privacy_public_fields_who(),
      keep: m.about_privacy_public_fields_keep()
    },
    {
      id: "private-fields",
      data: m.about_privacy_private_fields(),
      why: m.about_privacy_private_fields_why(),
      who: m.about_privacy_private_fields_who(),
      keep: m.about_privacy_private_fields_keep()
    },
    {
      id: "ai-assist",
      data: m.about_privacy_ai(),
      why: m.about_privacy_ai_why(),
      who: m.about_privacy_ai_who(),
      keep: m.about_privacy_ai_keep()
    },
    {
      id: "session",
      data: m.about_privacy_session(),
      why: m.about_privacy_session_why(),
      who: m.about_privacy_session_who(),
      keep: m.about_privacy_session_keep({ days: SESSION.maxAgeDays })
    },
    {
      id: "ip",
      data: m.about_privacy_ip(),
      why: m.about_privacy_ip_why(),
      who: m.about_privacy_ip_who(),
      keep: m.about_privacy_ip_keep()
    },
    {
      id: "visits",
      data: m.about_privacy_visits(),
      why: m.about_privacy_visits_why(),
      who: m.about_privacy_visits_who(),
      keep: m.about_privacy_visits_keep()
    },
    {
      id: "days",
      data: m.about_privacy_days(),
      why: m.about_privacy_days_why(),
      who: m.about_privacy_days_who(),
      keep: m.about_privacy_days_keep()
    },
    {
      id: "rating-lookups",
      data: m.about_privacy_lookups(),
      why: m.about_privacy_lookups_why(),
      who: m.about_privacy_lookups_who(),
      keep: m.about_privacy_lookups_keep()
    },
    {
      id: "company",
      data: m.about_privacy_company(),
      why: m.about_privacy_company_why(),
      who: m.about_privacy_company_who(),
      keep: m.about_privacy_company_keep()
    },
    {
      id: "league",
      data: m.about_privacy_league(),
      why: m.about_privacy_league_why(),
      who: m.about_privacy_league_who({ count: FRIEND_LEAGUE_PUBLIC_MIN }),
      keep: m.about_privacy_league_keep()
    }
  ]
}

/**
 * What Gitscout keeps, one row per kind of data. A list of small description lists rather than a table:
 * the four columns don't fit a phone, and each row still reads as "data, then why / who / how long".
 */
export function PrivacyTable() {
  return (
    <ul className="surface divide-y">
      {privacyRows().map((row) => (
        <li key={row.id} className="flex flex-col gap-2 px-4 py-3 text-sm">
          <p className="font-medium text-balance">{row.data}</p>
          <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[1.4fr_1.2fr_1fr]">
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{m.about_privacy_col_why()}</dt>
              <dd className="text-pretty text-foreground/80">{row.why}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{m.about_privacy_col_who()}</dt>
              <dd className="text-pretty text-foreground/80">{row.who}</dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{m.about_privacy_col_keep()}</dt>
              <dd className="text-pretty text-foreground/80">{row.keep}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  )
}
