import { RATING_CEILING, RATING_FLOOR } from "@/features/scout/helpers/shown-rarity-range"
import * as m from "@/paraglide/messages.js"

type Step = { id: string; title: string; body: string }

function steps(): Step[] {
  return [
    { id: "parts", title: m.about_step_parts_title(), body: m.about_step_parts_body() },
    { id: "weights", title: m.about_step_weights_title(), body: m.about_step_weights_body() },
    {
      id: "curve",
      title: m.about_step_curve_title(),
      body: m.about_step_curve_body({ floor: RATING_FLOOR, ceiling: RATING_CEILING })
    }
  ]
}

/** The rating in three numbered steps: parts add up to a raw stat, stats are weighted, the total is curved. */
export function AboutScoreSteps() {
  return (
    <ol className="grid gap-2 sm:grid-cols-3">
      {steps().map((step, index) => (
        <li key={step.id} className="surface flex gap-3 p-3 text-sm">
          <span
            aria-hidden
            className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary"
          >
            {index + 1}
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-medium text-balance">{step.title}</span>
            <span className="text-pretty text-muted-foreground">{step.body}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
