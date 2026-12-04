import { BadgeCheck } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/**
 * Profilini GitHub ile sahiplenmiş, onay koşullarını geçmiş geliştirici. Listede satırın tamamı bağlantı
 * olduğu için tetikleyici `z-10` ile üste çıkar; üzerine gelince açıklamayı yazar.
 */
type VerifiedIconProps = {
  /**
   * A tab stop that opens the tooltip. Off inside links and dense lists, where the name is read with
   * the row.
   */
  focusable?: boolean
}

export function VerifiedIcon({ focusable = false }: VerifiedIconProps) {
  const label = m.verified_label()
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={label}
            tabIndex={focusable ? 0 : undefined}
            className="relative z-10 inline-flex shrink-0 rounded-sm text-verified outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          />
        }
      >
        <BadgeCheck aria-hidden className="size-4" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
