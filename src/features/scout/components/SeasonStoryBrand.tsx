/** The story's top line: the brand, the player and the season, as on the share images. */
export function SeasonStoryBrand({ login, year }: { login: string; year: number }) {
  return (
    <p className="truncate font-mono text-xs tracking-[0.06em] text-(--ink-soft)">
      {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
      <b lang="en" className="font-bold text-(--ink)">
        GITSCOUT
      </b>{" "}
      · @{login} · {year}
    </p>
  )
}
