import { LanguageIcon } from "@/features/scout/components/LanguageIcon"
import { rankedLanguages } from "@/features/scout/helpers/player-language"
import type { ListPlayer } from "@/features/scout/types/player.types"

/** Icons in the column; the label still names every language. */
const MAX_ICONS = 2

type PlayerLanguagesProps = {
  player: Pick<ListPlayer, "languages">
}

/** The player's main languages as icons, biggest share first. */
export function PlayerLanguages({ player }: PlayerLanguagesProps) {
  const languages = rankedLanguages(player)
  if (languages.length === 0) return <span className="text-muted-foreground/60">–</span>
  const label = languages.join(", ")

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1.5 align-middle"
    >
      {languages.slice(0, MAX_ICONS).map((language) => (
        <LanguageIcon key={language} name={language} className="size-4.5" />
      ))}
    </span>
  )
}
