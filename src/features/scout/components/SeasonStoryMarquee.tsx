/**
 * Faint rows of words drifting sideways behind the top of a screen, each row the other way and with its own
 * words: the screen's subject in the background, moving, without reaching the chart below.
 */
export function SeasonStoryMarquee({ rows }: { rows: readonly (readonly string[])[] }) {
  return (
    <span
      aria-hidden
      className="season-story-outline-layer season-story-marquee pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-[1.5cqw] overflow-hidden"
    >
      {rows.map((words, row) => {
        // Repeated so one copy is wider than the frame; sliding by half then loops without a seam.
        const line = Array.from({ length: 3 }, () => words.join(" · ")).join(" · ")
        return (
          <span key={words.join()} data-row={row} className="season-story-marquee-row">
            <span>{line} · </span>
            <span>{line} · </span>
          </span>
        )
      })}
    </span>
  )
}
