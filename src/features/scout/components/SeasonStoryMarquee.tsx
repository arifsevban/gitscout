/**
 * Faint rows of words drifting sideways behind a screen, each row the other way: the screen's subject in
 * the background, moving, without taking the eye from the fact in front.
 */
export function SeasonStoryMarquee({ words }: { words: readonly string[] }) {
  const line = words.join(" · ")
  return (
    <span
      aria-hidden
      className="season-story-outline-layer pointer-events-none absolute inset-0 flex flex-col justify-center gap-[2cqh] overflow-hidden"
    >
      {[0, 1, 2].map((row) => (
        <span key={row} data-row={row} className="season-story-marquee-row">
          {/* Written twice, so sliding by half its width loops without a seam. */}
          <span>{line} · </span>
          <span>{line} · </span>
        </span>
      ))}
    </span>
  )
}
