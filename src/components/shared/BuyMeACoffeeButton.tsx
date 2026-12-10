import { cn } from "cn"

import type { OutboundPlacement } from "@/schemas/analytics.schema"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import { buttonVariants } from "@/components/ui/button"
import { Bmc } from "@/components/ui/svgs/bmc"
import * as m from "@/paraglide/messages.js"

type BuyMeACoffeeButtonProps = {
  /** Where the button sits, for the outbound click's analytics. */
  placement: OutboundPlacement
  size?: "sm" | "default"
  className?: string
}

/**
 * Buy Me a Coffee's official yellow and logo. The brand colour stays outside the theme; the colours are fixed so it looks the same in
 * light and dark themes.
 */
export function BuyMeACoffeeButton({
  placement,
  size = "default",
  className
}: BuyMeACoffeeButtonProps) {
  return (
    <a
      href={siteConfig.links.buyMeACoffee}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent({ name: "outbound_clicked", target: "sponsor", placement })}
      className={cn(
        buttonVariants({ size }),
        "bg-[#ffdd00] text-[#0d0c22] shadow-xs hover:bg-[#ffdd00]/90",
        className
      )}
    >
      <Bmc aria-hidden className="h-4 w-auto" />
      {m.footer_support()}
      <span className="sr-only"> {m.new_tab()}</span>
    </a>
  )
}
