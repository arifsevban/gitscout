import type { ReactNode } from "react"

import { cn } from "cn"

/**
 * A small dark card laid on a story screen at a slight angle, arriving once the screen's chart has played:
 * the contributions screen's comparison, the weekday split and the other screens' side facts share it.
 */
export function SeasonStoryTiltCard({
  label,
  tilt = "left",
  align = "start",
  delay,
  className,
  children
}: {
  label: string
  /** Which way the card leans, so two cards on one screen read as a loose stack. */
  tilt?: "left" | "right"
  /** Which side of the screen the card keeps to. */
  align?: "start" | "end"
  /** When the card rises, in ms; several cards on one screen arrive one after another. */
  delay?: number
  className?: string
  children: ReactNode
}) {
  return (
    <div
      style={delay === undefined ? undefined : { "--card-delay": `${delay}ms` }}
      className={cn(
        "season-story-after-chart flex flex-col gap-2 rounded-2xl px-4 py-3",
        align === "start" ? "self-start" : "self-end",
        tilt === "left" ? "season-story-growth" : "season-story-split",
        className
      )}
    >
      <span className="font-mono text-[11px] font-semibold tracking-widest text-white/60 uppercase">
        {label}
      </span>
      {children}
    </div>
  )
}
