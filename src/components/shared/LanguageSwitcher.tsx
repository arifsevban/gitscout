import { Languages } from "lucide-react"

import { trackFeatureOnce } from "@/lib/analytics"

import * as m from "@/paraglide/messages.js"
import { getLocale, setLocale } from "@/paraglide/runtime.js"

/**
 * İki dil arasında geçiş. `setLocale` yerelleştirilmiş adresi yeni bir belge olarak açar,
 * böylece sunucunun ürettiği HTML ile URL hep aynı dilde olur.
 */
export function LanguageSwitcher() {
  const next = getLocale() === "tr" ? "en" : "tr"

  return (
    <button
      type="button"
      lang={next}
      onClick={() => {
        trackFeatureOnce("language_switch")
        void setLocale(next)
      }}
      className="relative inline-flex min-h-6 items-center gap-1.5 rounded-sm font-mono text-sm text-muted-foreground transition-colors outline-none after:absolute after:-inset-x-1.5 after:-inset-y-2.5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <Languages aria-hidden className="size-4" />
      {/* The short code keeps the header narrow; the full language name stays for screen readers. */}
      <span>
        {next.toUpperCase()}
        <span className="sr-only"> {m.language_switch()}</span>
      </span>
    </button>
  )
}
