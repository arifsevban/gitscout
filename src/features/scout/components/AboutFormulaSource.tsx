import { ExternalLink } from "lucide-react"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"
import * as m from "@/paraglide/messages.js"

/** Where every threshold and weight on this page lives in the source. */
const SCORING_SOURCE_URL = `${siteConfig.links.github}/blob/master/src/features/scout/constants/scoring.constants.ts`

/** The formula's version and a link to its source, as proof that the numbers above are the real ones. */
export function AboutFormulaSource() {
  return (
    <p className="text-sm text-muted-foreground">
      {m.about_formula_version({ version: SCORE_VERSION })}
      {" · "}
      <a
        href={SCORING_SOURCE_URL}
        target="_blank"
        rel="noreferrer"
        onClick={() =>
          trackEvent({ name: "outbound_clicked", target: "github_source", placement: "about" })
        }
        className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:no-underline"
      >
        {m.about_formula_source()}
        <ExternalLink aria-hidden className="size-3.5" />
        <span className="sr-only">{m.new_tab()}</span>
      </a>
    </p>
  )
}
