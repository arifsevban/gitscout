import { COMPANY_LEAGUE_MIN } from "@/constants/league.constants"

/**
 * Whether a company is on the league board and in the sitemap: once enough people name it, or as soon as one
 * verified member does. They chose to be on Gitscout, so leaving their company off the list would leave them out
 * too. The monthly race still waits for `LEAGUE_ACTIVE_MIN` verified members.
 */
export function isListedCompany(
  members: readonly { login: string }[],
  isVerified: (login: string) => boolean
): boolean {
  return members.length >= COMPANY_LEAGUE_MIN || members.some((member) => isVerified(member.login))
}
