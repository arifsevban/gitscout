import { LoaderCircle, Sparkles } from "lucide-react"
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
  // The tick shows the new choice at once while it saves, so the click never looks ignored.
  const shown = update.isPending ? update.variables : hidden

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
          checked={shown}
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
          <span className="flex items-center gap-2 text-sm font-medium">
            {m.settings_ai_tools_hide()}
            {update.isPending ? (
              <span
                role="status"
                className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground"
              >
                <LoaderCircle aria-hidden className="size-3 motion-safe:animate-spin" />
                {m.settings_saving()}
              </span>
            ) : null}
          </span>
          <span className="text-xs text-pretty text-muted-foreground">
            {m.settings_ai_tools_hint()}
          </span>
        </span>
      </Label>
    </section>
  )
}
