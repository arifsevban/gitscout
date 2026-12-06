import { LOGIN_RETURNS } from "@/constants/account.constants"
import type { LoginReturn } from "@/constants/account.constants"
import { LEAGUE_CODE_PATTERN } from "@/constants/league.constants"

const LEAGUE_PREFIX = "league:"
const COMPANY_PREFIX = "company:"
/** The same shape as a company league's slug; kept here so this shared helper needs no feature import. */
const COMPANY_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * The path a finished sign-in returns to, from the cookie the sign-in started with. Only keys of the
 * fixed list, a league's well-formed code and a company league's slug resolve; any other value (a URL, a path, an unknown key)
 * gives undefined, so the cookie can never send someone to an address of its own.
 */
export function loginReturnPath(value: string | undefined): string | undefined {
  if (value?.startsWith(LEAGUE_PREFIX)) {
    const code = value.slice(LEAGUE_PREFIX.length)
    return LEAGUE_CODE_PATTERN.test(code) ? `${LOGIN_RETURNS.league}/${code}` : undefined
  }
  if (value?.startsWith(COMPANY_PREFIX)) {
    const slug = value.slice(COMPANY_PREFIX.length)
    return slug.length <= 40 && COMPANY_SLUG_PATTERN.test(slug)
      ? `${LOGIN_RETURNS.league}/c/${slug}`
      : undefined
  }
  return Object.entries(LOGIN_RETURNS).find(([key]) => key === value)?.[1]
}

export const isLoginReturn = (value: string): value is LoginReturn =>
  loginReturnPath(value) !== undefined
