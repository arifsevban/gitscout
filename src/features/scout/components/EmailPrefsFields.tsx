import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import type { EmailPrefs } from "@/features/scout/api/player-store"
import * as m from "@/paraglide/messages.js"

type EmailPrefsFieldsProps = {
  value: EmailPrefs
  onChange: (change: Partial<EmailPrefs>) => void
  disabled?: boolean
}

const OPTIONS = [
  { key: "weekly", label: m.email_weekly_label, hint: m.email_weekly_hint },
  { key: "news", label: m.email_news_label, hint: m.email_news_hint }
] as const

/** The two opt-in email choices, each with what it sends and how often; used in setup and in settings. */
export function EmailPrefsFields({ value, onChange, disabled }: EmailPrefsFieldsProps) {
  return (
    <div className="flex flex-col gap-2">
      {OPTIONS.map(({ key, label, hint }) => (
        <Label
          key={key}
          className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal transition-colors has-data-checked:border-foreground has-data-checked:bg-muted"
        >
          <Checkbox
            checked={value[key]}
            onCheckedChange={(checked) => onChange({ [key]: checked === true })}
            disabled={disabled}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{label()}</span>
            <span className="text-xs text-pretty text-muted-foreground">{hint()}</span>
          </span>
        </Label>
      ))}
    </div>
  )
}
