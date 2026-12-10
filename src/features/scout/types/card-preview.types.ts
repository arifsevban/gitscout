import type { Team } from "@/constants/team.constants"

import type { CreatorId } from "@/features/scout/constants/creator-cards.constants"

/**
 * Special faces of the card: celebration cards appear on a specific day or on a day personal to the person; team cards
 * are in club colors, chosen on request. Anyone can
 * preview the GitHub Star card; a permanent choice will be open only to those in the GitHub Stars program. The pixel and
 * brick cards redraw the whole card in another style; they are drawn in the browser, only on the profile.
 */
export type CardOccasion =
  | "birthday"
  | "womens-day"
  | "programmers-day"
  | "republic-day"
  | "halloween"
  | "new-year"
  | "github-star"
  | "pixel"
  | "brick"
  | Team
  | CreatorId
