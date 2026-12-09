import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BADGE_SIZES } from "@/features/scout/constants/badge.constants"
import { badgeSizeSchema } from "@/features/scout/schemas/badge.schema"
import type { BadgeSize } from "@/features/scout/schemas/badge.schema"
import * as m from "@/paraglide/messages.js"

const SIZE_LABELS = {
  mini: m.readme_size_mini,
  medium: m.readme_size_medium,
  full: m.readme_size_full
} as const satisfies Record<BadgeSize, () => string>

type ReadmeBadgeSizeTabsProps = {
  value: BadgeSize
  onChange: (size: BadgeSize) => void
}

/** Small tabs for the README badge's size: mini strip, medium card, full card. */
export function ReadmeBadgeSizeTabs({ value, onChange }: ReadmeBadgeSizeTabsProps) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        const parsed = badgeSizeSchema.safeParse(next)
        if (parsed.success) onChange(parsed.data)
      }}
    >
      <TabsList aria-label={m.readme_size_label()} className="h-8">
        {BADGE_SIZES.map((item) => (
          <TabsTrigger key={item} value={item} className="px-3 text-xs">
            {SIZE_LABELS[item]()}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
