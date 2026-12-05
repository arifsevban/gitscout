/**
 * The story's top line, the same on every screen and every saved picture: the logo and the brand, then the
 * player and the season.
 */
export function SeasonStoryBrand({ login, year }: { login: string; year: number }) {
  return (
    <p className="flex min-w-0 items-center gap-2 font-mono text-sm tracking-[0.06em] text-(--ink-soft)">
      <img src="/logo.svg" alt="" width={20} height={20} className="size-5 shrink-0" />
      {/* The brand uppercases as English: in Turkish its "i" would turn into "İ". */}
      <b lang="en" className="shrink-0 font-bold tracking-[0.08em] text-(--ink)">
        GITSCOUT
      </b>
      <span className="truncate">
        · @{login} · {year}
      </span>
    </p>
  )
}
