import { Sparkles } from "lucide-react"
import { toast } from "sonner"

import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { useAiToolsHidden } from "@/features/scout/hooks/use-ai-tools-hidden"
import { useUpdateAiToolsHidden } from "@/features/scout/hooks/use-update-ai-tools-hidden"
import * as m from "@/paraglide/messages.js"

/** Settings section to hide the AI assist card on the verified owner's profile; the tick saves at once. */
export function AiToolsPrefsSection() {
  const { hidden, loaded } = useAiToolsHidden()
  const update = useUpdateAiToolsHidden()

  return (
    <section
      id="ai-tools-prefs"
      aria-labelledby="ai-tools-prefs-heading"
      className="surface flex scroll-mt-20 flex-col gap-3 p-4"
    >
      <h2 id="ai-tools-prefs-heading" className="flex items-center gap-2 text-base font-semibold">
        <Sparkles aria-hidden className="size-4" />
        {m.ai_tools_heading()}
      </h2>
      <Label className="flex cursor-pointer items-start gap-2.5 font-normal">
        <Checkbox
          checked={hidden}
          disabled={!loaded || update.isPending}
          onCheckedChange={(checked) =>
            update.mutate(checked === true, {
              onSuccess: () => toast.success(m.settings_ai_tools_saved()),
              onError: () => toast.error(m.profile_save_failed())
            })
          }
          className="mt-0.5"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">{m.settings_ai_tools_hide()}</span>
          <span className="text-xs text-pretty text-muted-foreground">
            {m.settings_ai_tools_hint()}
          </span>
        </span>
      </Label>
    </section>
  )
}
