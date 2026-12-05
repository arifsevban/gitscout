import type { CSSProperties, PointerEvent, ReactNode } from "react"

import { Flame, TrendingUp, UserRound } from "lucide-react"

import { prefersReducedMotion } from "@/features/scout/helpers/prefers-reduced-motion"
import { usePauseOffscreen } from "@/features/scout/hooks/use-pause-offscreen"
import { useSeenOnce } from "@/features/scout/hooks/use-seen-once"
import * as m from "@/paraglide/messages.js"

/** How busy each day of the small contribution grid looks, 0 to 4; 14 weeks of 7 days, read column by column. */
const GRID_LEVELS = [
  0, 1, 0, 2, 1, 0, 0, 1, 2, 1, 3, 2, 1, 0, 2, 3, 2, 1, 0, 1, 0, 0, 1, 2, 3, 4, 2, 1, 1, 2, 3, 2, 1,
  0, 0, 2, 3, 4, 3, 2, 1, 1, 0, 1, 2, 1, 3, 2, 0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 2, 4, 3, 1, 0, 1, 2, 3,
  2, 1, 0, 0, 2, 3, 4, 4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 4, 4, 3, 2, 3, 4, 3, 4, 2, 3, 4
] as const

/** The mentors' faces, drawn in three colours; the middle one is a step ahead and sits a little higher. */
const MENTOR_TONES = [
  "from-sky-300 to-sky-500",
  "from-amber-200 to-amber-400",
  "from-violet-300 to-violet-500"
] as const

/** Days in the streak row; the run lights up from the left. */
const STREAK_DAYS = 10

/** The language bar's three shares, largest first. */
const LANGUAGE_SHARES = [
  { share: 58, className: "bg-sky-400" },
  { share: 27, className: "bg-amber-400" },
  { share: 15, className: "bg-violet-400" }
] as const

/**
 * What the recap holds, as six small animated cards under the recap page's hero: the contribution grid, the mentors
 * suggested to bronze and silver cards, the longest streak, the languages, the rank and the summary card. The pictures are drawings, not anyone's
 * numbers, so nothing is read from the database. Their animations wait until the row first comes on screen; then
 * one small detail on most cards keeps moving, gently, while the row is on screen, and pointing at a card gives its
 * drawing a small move.
 */
export function RecapPeek() {
  const ref = useSeenOnce<HTMLElement>()
  const listRef = usePauseOffscreen<HTMLUListElement>()
  return (
    <section
      ref={ref}
      aria-labelledby="recap-peek-title"
      className="recap-peek flex flex-col gap-4"
    >
      <h2
        id="recap-peek-title"
        className="font-mono text-xs tracking-widest text-muted-foreground uppercase"
      >
        {m.recap_peek_title()}
      </h2>
      <ul ref={listRef} className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <PeekCard title={m.season_summary_contributions()} text={m.recap_peek_contributions()}>
          <ContributionGrid />
        </PeekCard>
        <PeekCard title={m.recap_peek_mentors_title()} text={m.recap_peek_mentors()}>
          <Mentors />
        </PeekCard>
        <PeekCard title={m.season_summary_streak()} text={m.recap_peek_streak()}>
          <StreakRow />
        </PeekCard>
        <PeekCard title={m.season_summary_languages()} text={m.recap_peek_languages()}>
          <LanguageBar />
        </PeekCard>
        <PeekCard title={m.recap_peek_rank_title()} text={m.recap_peek_rank()}>
          <RankLine />
        </PeekCard>
        <PeekCard title={m.recap_peek_card_title()} text={m.recap_peek_card()}>
          <MiniCard />
        </PeekCard>
      </ul>
    </section>
  )
}

function PeekCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <li
      onPointerEnter={nudge}
      className="recap-peek-card flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border"
    >
      {/* A drawing only; the title and line below say what it stands for. */}
      <div aria-hidden className="flex h-16 items-end">
        {children}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-xs text-pretty text-muted-foreground">{text}</p>
      </div>
    </li>
  )
}

/** Every card's hover move ends this long after it starts, the contribution grid's pace, so none feels rushed. */
const NUDGE_TOTAL = 850

/** Eases in and out gently, so a move neither jumps at the start nor stops dead. */
const SOFT = "cubic-bezier(0.37, 0, 0.23, 1)"

/**
 * Each drawing's small hover move: from part of the way back to finished, so nothing vanishes and starts over.
 * `stagger` spaces the parts by their `--i`; each part's length is whatever is left of the total after its delay.
 */
const NUDGES: {
  selector: string
  keyframes: Keyframe[]
  stagger: number
  easing: string
  /** A longer total for a move that should feel slower than the rest. */
  total?: number
}[] = [
  {
    selector: ".recap-peek-pop:not(.recap-peek-avatar)",
    keyframes: [
      { opacity: 0.55, scale: "0.8" },
      { opacity: 1, scale: "1" }
    ],
    stagger: 30,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)"
  },
  {
    // Scale only: the middle face's lift is a translate, which an animated translate would undo.
    selector: ".recap-peek-avatar",
    keyframes: [
      { opacity: 0.8, scale: "0.9" },
      { opacity: 1, scale: "1" }
    ],
    stagger: 40,
    easing: SOFT,
    total: 1100
  },
  {
    selector: ".recap-peek-light",
    keyframes: [{ opacity: 0.35 }, { opacity: 1 }],
    stagger: 40,
    easing: "ease-out"
  },
  {
    selector: ".recap-peek-fill",
    keyframes: [{ transform: "scaleX(0.85)" }, { transform: "scaleX(1)" }],
    stagger: 30,
    easing: SOFT
  },
  {
    selector: ".recap-peek-draw",
    keyframes: [{ clipPath: "inset(-25% 45% -25% 0)" }, { clipPath: "inset(-25% 0 -25% 0)" }],
    stagger: 0,
    easing: SOFT
  },
  {
    selector: ".recap-peek-tilt",
    keyframes: [
      { translate: "0 0.2rem", scale: "0.96" },
      { translate: "0 0", scale: "1" }
    ],
    stagger: 0,
    easing: SOFT
  }
]

/**
 * A small move on the card's drawing when it is pointed at, starting part of the way back rather than from
 * nothing. It always plays to the end: pointing again while it runs does nothing, so hovering on and off never
 * rewinds it. Not before the row's own first play, and not for people who ask for reduced motion.
 */
function nudge(event: PointerEvent<HTMLLIElement>) {
  const card = event.currentTarget
  if (card.dataset.nudging !== undefined || !card.closest("[data-seen]")) return
  if (prefersReducedMotion()) return
  const running = NUDGES.flatMap(({ selector, keyframes, stagger, easing, total = NUDGE_TOTAL }) =>
    Array.from(card.querySelectorAll<HTMLElement>(selector), (element) => {
      const index = Number(element.style.getPropertyValue("--i")) || 0
      const delay = Math.min(index * stagger, total / 2)
      return element.animate(keyframes, {
        duration: total - delay,
        delay,
        easing,
        fill: "backwards"
      })
    })
  )
  card.dataset.nudging = ""
  // A cancelled animation rejects its promise; either way the card is free for the next pointing.
  void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
    delete card.dataset.nudging
  })
}

/** A stagger index for the CSS animation delay. */
const step = (index: number) => ({ "--i": index }) as CSSProperties

const LEVEL_CLASS = [
  "bg-foreground/8",
  "bg-sky-400/30",
  "bg-sky-400/50",
  "bg-sky-400/75",
  "bg-sky-400"
] as const

function ContributionGrid() {
  return (
    <div className="grid h-full w-full grid-flow-col grid-rows-7 gap-0.5">
      {GRID_LEVELS.map((level, index) => (
        <span
          key={index}
          style={step(Math.floor(index / 7))}
          className={`recap-peek-pop rounded-[2px] ${LEVEL_CLASS[level]}`}
        >
          {/* Today, the newest day, keeps blinking softly. */}
          {index === GRID_LEVELS.length - 1 ? (
            <span className="recap-peek-blink block size-full rounded-[2px] bg-sky-200" />
          ) : null}
        </span>
      ))}
    </div>
  )
}

function Mentors() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex -space-x-2.5">
        {MENTOR_TONES.map((tone, index) => (
          <span
            key={tone}
            style={step(index * 3)}
            className={`recap-peek-pop recap-peek-avatar relative grid size-11 place-items-center rounded-full bg-linear-to-b ring-3 ring-card ${tone} ${index === 1 ? "z-10 -translate-y-1" : ""}`}
          >
            <UserRound className="size-5 text-white/85" />
          </span>
        ))}
      </div>
    </div>
  )
}

function StreakRow() {
  return (
    <div className="flex w-full items-center gap-1">
      {Array.from({ length: STREAK_DAYS }, (_, index) => (
        <span
          key={index}
          style={step(index)}
          className="recap-peek-light aspect-square flex-1 rounded-[3px] bg-orange-400"
        />
      ))}
      <span style={step(STREAK_DAYS)} className="recap-peek-pop ms-1 shrink-0">
        <Flame className="recap-peek-flicker size-6 fill-orange-400/30 text-orange-400" />
      </span>
    </div>
  )
}

function LanguageBar() {
  return (
    <div className="flex w-full flex-col gap-2.5">
      <div className="relative flex h-3 w-full gap-0.5 overflow-hidden rounded-full">
        {LANGUAGE_SHARES.map((part, index) => (
          <span
            key={part.className}
            style={{ ...step(index * 3), width: `${part.share}%` }}
            className={`recap-peek-fill h-full ${part.className}`}
          />
        ))}
        {/* A light that slides across the bar now and then. */}
        <span className="recap-peek-sheen absolute inset-y-0 w-1/4 bg-linear-to-r from-transparent via-white/45 to-transparent" />
      </div>
      <div className="flex gap-3">
        {LANGUAGE_SHARES.map((part, index) => (
          <span
            key={part.className}
            style={step(index * 3 + 4)}
            className="recap-peek-pop flex items-center gap-1"
          >
            <span className={`size-2 rounded-full ${part.className}`} />
            <span className="h-1.5 w-6 rounded-full bg-foreground/15" />
          </span>
        ))}
      </div>
    </div>
  )
}

function RankLine() {
  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="0 0 120 48"
        preserveAspectRatio="none"
        className="recap-peek-draw h-full w-full overflow-visible"
      >
        <polyline
          points="2,40 18,36 34,38 50,28 66,30 82,18 100,12"
          className="fill-none stroke-emerald-400"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        style={step(12)}
        className="recap-peek-pop absolute -top-1 right-0 grid size-6 place-items-center rounded-full bg-emerald-400/15 text-emerald-400"
      >
        <TrendingUp className="recap-peek-bob size-3.5" />
      </span>
    </div>
  )
}

function MiniCard() {
  return (
    <div className="flex h-full w-full items-end justify-center">
      <div className="recap-peek-tilt">
        <div className="recap-peek-float flex h-16 w-12 flex-col items-center gap-1 rounded-md bg-linear-to-b from-amber-200 to-amber-400 p-1.5 shadow-sm">
          <span className="size-4 rounded-full bg-amber-900/25" />
          <span className="h-1 w-7 rounded-full bg-amber-900/30" />
          <span className="mt-auto grid w-full grid-cols-3 gap-0.5">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} className="h-1 rounded-full bg-amber-900/25" />
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}
