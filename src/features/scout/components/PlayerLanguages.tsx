import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import type { Language } from "@/features/scout/constants/language.constants"
import { shownLanguages } from "@/features/scout/helpers/player-language"
import type { ListPlayer } from "@/features/scout/types/player.types"

type PlayerLanguagesProps = {
  player: Pick<ListPlayer, "languages" | "topLanguage">
  /** The language the list is filtered by; shown instead of the biggest one, so every row shows why it matched. */
  filtered?: Language
}

/**
 * The icon of the player's biggest language; the label names the others too. One icon per row, since rows
 * with one and two side by side never line up.
 */
export function PlayerLanguages({ player, filtered }: PlayerLanguagesProps) {
  const languages = shownLanguages(player)
  const main = languages.find((language) => language === filtered) ?? languages[0]
  if (!main) return <span className="text-muted-foreground/60">–</span>
  const label = languages.join(", ")

  return (
    <span role="img" aria-label={label} title={label} className="inline-flex align-middle">
      <LanguageIcon name={main} className="size-5" />
    </span>
  )
}
