import { Star } from "lucide-react"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import * as m from "@/paraglide/messages.js"

type GithubStarLinkProps = {
  /** Metni ve analitikte tıklanan yerleşimi seçer. */
  placement: "hero" | "recap" | "profile" | "duel"
  className?: string
}

/** Dillerde sözcük sırası farklı; yıldız ikonu cümlenin içinde, iki parçanın arasında durur. */
const TEXT = {
  hero: { before: m.github_star_hero_before, after: m.github_star_hero_after },
  recap: { before: m.github_star_hero_before, after: m.github_star_hero_after },
  profile: { before: m.github_star_hero_before, after: m.github_star_hero_after },
  // After a duel the visitor has just enjoyed the product, so the ask leans on that rather than on "open source".
  duel: { before: m.github_star_duel_before, after: m.github_star_duel_after }
} as const

/** Sayfa içindeki sakin "GitHub'da ⭐ ver" çağrısı; asıl eylemle yarışmasın diye soluk renkte. */
export function GithubStarLink({ placement, className }: GithubStarLinkProps) {
  const text = TEXT[placement]
  return (
    <a
      href={siteConfig.links.github}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent({ name: "github_star_clicked", placement })}
      className={cn(
        "inline-flex min-h-6 items-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring",
        className
      )}
    >
      {text.before()}
      <span role="img" aria-label={m.github_star_word()} className="inline-flex">
        <Star aria-hidden className="size-3.5 fill-github-star text-github-star" />
      </span>
      {text.after()}
      <span className="sr-only"> {m.new_tab()}</span>
    </a>
  )
}
