import "@fontsource-variable/bricolage-grotesque/index.css"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react"

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from "lucide-react"
import { cn } from "cn"

import { SeasonStorySlide } from "@/features/scout/components/SeasonStorySlide"
import type { SeasonStoryActions } from "@/features/scout/components/SeasonStorySlide"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/scout/constants/season-share.constants"
import { prefersReducedMotion } from "@/features/scout/helpers/prefers-reduced-motion"
import { seasonStorySlides } from "@/features/scout/helpers/season-story"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import type { SeasonReport } from "@/features/scout/types/season.types"
import * as m from "@/paraglide/messages.js"

/** How long a screen stays before the next one; the last screen waits for the viewer. */
const SLIDE_MS = 6000
/** A press shorter than this is a tap; a longer one only holds the screen. */
const TAP_MS = 250
/** The left part of the frame goes back, the rest goes forward, as in story apps. */
const BACK_ZONE = 0.3
/** Room the finale keeps around the card for the headline, the badge and the buttons. */
const FINALE_CHROME = 420
const CARD_W = 320
const CARD_H = 480

type SeasonStoryProps = {
  report: SeasonReport
  voice: "own" | "other"
  /** The card face the share images use, so the finale shows the same one. */
  occasion: CardOccasion | null
  onClose: () => void
  onSaveStory: () => void
  storyBusy: boolean
  onSaveCard: () => void
  cardBusy: boolean
}

/**
 * The season as a full-screen story over the report: one large fact per screen, the card's own colour behind
 * it, ending on the card with its share image. Screens move on by themselves; a tap on the right goes on, on
 * the left goes back, a press holds. Arrow keys, Space and Esc do the same from a keyboard, and the report
 * stays underneath for the details.
 */
export function SeasonStory({
  report,
  voice,
  occasion,
  onClose,
  onSaveStory,
  storyBusy,
  onSaveCard,
  cardBusy
}: SeasonStoryProps) {
  const slides = seasonStorySlides(report)
  const [index, setIndex] = useState(0)
  // Bumped to restart the current screen's timer, as when going back from the first screen.
  const [run, setRun] = useState(0)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [hidden, setHidden] = useState(false)
  // Read in the browser only; the story never renders on the server.
  const [reduced] = useState(prefersReducedMotion)
  const [frameHeight, setFrameHeight] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const press = useRef<{ at: number; x: number } | null>(null)

  const last = slides.length - 1
  const slide = slides[Math.min(index, last)]
  const atEnd = index >= last
  const stopped = paused || held || hidden
  const autoplay = !reduced && !atEnd

  const next = () => {
    if (index < last) setIndex(index + 1)
  }
  const previous = () => {
    if (index > 0) setIndex(index - 1)
    else setRun(run + 1)
  }
  const replay = () => {
    setIndex(0)
    setRun(run + 1)
    setPaused(false)
  }

  // The page under the story stays still; focus goes back where it was once the story closes.
  useEffect(() => {
    const opener = document.activeElement
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = "hidden"
    rootRef.current?.focus()
    return () => {
      root.style.overflow = overflow
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  // Replay, pause and the finale's buttons come and go; a key press must still reach the story after
  // the focused one disappears or turns disabled.
  useEffect(() => {
    const root = rootRef.current
    const active = document.activeElement
    if (!root) return
    if (!root.contains(active) || (active instanceof HTMLButtonElement && active.disabled)) {
      root.focus()
    }
  })

  // A story in a background tab shouldn't run on unseen.
  useEffect(() => {
    const sync = () => setHidden(document.visibilityState === "hidden")
    document.addEventListener("visibilitychange", sync)
    return () => document.removeEventListener("visibilitychange", sync)
  }, [])

  // The finale's card fits whatever height the frame has.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFrameHeight(entry.contentRect.height)
    })
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  const cardScale = Math.max(
    0.5,
    Math.min(1, frameHeight ? (frameHeight - FINALE_CHROME) / CARD_H : 0.7, 340 / CARD_W)
  )

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const onControl = event.target instanceof HTMLElement && event.target.closest("button, a")
    if (event.key === "ArrowRight") {
      event.preventDefault()
      next()
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      previous()
    } else if (event.key === "Escape") {
      event.preventDefault()
      onClose()
    } else if (event.key === " " && !onControl) {
      event.preventDefault()
      setPaused(!paused)
    } else if (event.key === "Tab") {
      trapFocus(event, rootRef.current)
    }
  }

  // Buttons and links inside a screen keep their own clicks; everywhere else is a tap zone.
  const isControl = (event: PointerEvent) =>
    event.target instanceof HTMLElement && event.target.closest("button, a") !== null

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isControl(event) || event.button !== 0) return
    press.current = { at: performance.now(), x: event.clientX }
    setHeld(true)
  }
  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = press.current
    press.current = null
    setHeld(false)
    if (!start || performance.now() - start.at > TAP_MS) return
    const box = event.currentTarget.getBoundingClientRect()
    if (start.x - box.left < box.width * BACK_ZONE) previous()
    else next()
  }
  const pointerCancel = () => {
    press.current = null
    setHeld(false)
  }

  const actions: SeasonStoryActions = {
    onSaveStory,
    storyBusy,
    onSaveCard,
    cardBusy,
    onClose
  }

  const style = {
    "--tier": SEASON_SHARE_TIER[report.card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    "--story-ms": `${SLIDE_MS}ms`
  } as CSSProperties

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={m.season_story_label({ year: report.season.year })}
      tabIndex={-1}
      onKeyDown={keyDown}
      style={style}
      className="season-story fixed inset-0 z-[60] flex items-center justify-center bg-black text-white outline-none sm:gap-6"
    >
      <button
        type="button"
        onClick={previous}
        aria-label={m.season_story_previous()}
        className="season-story-side inline-flex max-sm:hidden"
      >
        <ChevronLeft aria-hidden />
      </button>

      <div
        ref={frameRef}
        data-rarity={report.card.rarity}
        className="season-share season-story-frame relative flex h-dvh w-full flex-col overflow-hidden sm:aspect-9/16 sm:h-[min(100dvh-2rem,56rem)] sm:w-auto sm:rounded-3xl"
      >
        <div className="relative z-10 flex flex-col gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <ol
            aria-label={m.season_story_progress({ current: index + 1, total: slides.length })}
            className="flex gap-1"
          >
            {slides.map((item, itemIndex) => (
              <li
                key={item.kind}
                className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
              >
                <span
                  key={itemIndex === index ? `${index}-${run}` : undefined}
                  onAnimationEnd={itemIndex === index ? next : undefined}
                  style={{ animationPlayState: stopped ? "paused" : "running" }}
                  className={cn(
                    "block h-full origin-left rounded-full bg-white",
                    itemIndex < index || (itemIndex === index && !autoplay)
                      ? "scale-x-100"
                      : itemIndex === index
                        ? "season-story-progress"
                        : "scale-x-0"
                  )}
                />
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-mono text-xs tracking-[0.06em] text-white/75">
              {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
              <b lang="en" className="font-bold text-white">
                GITSCOUT
              </b>{" "}
              · @{report.card.login} · {report.season.year}
            </p>
            <div className="flex shrink-0 items-center">
              {atEnd ? (
                <button
                  type="button"
                  onClick={replay}
                  aria-label={m.season_story_replay()}
                  className="season-story-icon"
                >
                  <RotateCcw aria-hidden />
                </button>
              ) : null}
              {autoplay ? (
                <button
                  type="button"
                  onClick={() => setPaused(!paused)}
                  aria-label={paused ? m.season_story_resume() : m.season_story_pause()}
                  className="season-story-icon"
                >
                  {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label={m.season_story_close()}
                className="season-story-icon"
              >
                <X aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div
          onPointerDown={pointerDown}
          onPointerUp={pointerUp}
          onPointerCancel={pointerCancel}
          onPointerLeave={pointerCancel}
          onContextMenu={(event) => event.preventDefault()}
          // Sized by the frame, not its content, so a screen can size its type and charts to it.
          className="[container-type:size] relative min-h-0 flex-1 touch-manipulation px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] select-none"
        >
          {slide ? (
            <div key={`${index}-${run}`} aria-live="polite" className="season-story-in h-full">
              <SeasonStorySlide
                slide={slide}
                report={report}
                voice={voice}
                occasion={occasion}
                cardScale={cardScale}
                actions={actions}
              />
            </div>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={next}
        disabled={atEnd}
        aria-label={m.season_story_next()}
        className="season-story-side inline-flex max-sm:hidden"
      >
        <ChevronRight aria-hidden />
      </button>
    </div>
  )
}

/** A modal: Tab stays inside. */
function trapFocus(event: KeyboardEvent<HTMLDivElement>, root: HTMLElement | null) {
  const focusable = Array.from(
    root?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]") ?? []
  ).filter((element) => element.offsetParent !== null)
  const first = focusable[0]
  const lastItem = focusable.at(-1)
  if (!first || !lastItem) return
  if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
    event.preventDefault()
    lastItem.focus()
  } else if (!event.shiftKey && document.activeElement === lastItem) {
    event.preventDefault()
    first.focus()
  }
}
