import { LOGIN_RETURNS } from "@/constants/account.constants"
import type { LoginReturn } from "@/constants/account.constants"
import { LEAGUE_CODE_PATTERN } from "@/constants/league.constants"

const LEAGUE_PREFIX = "league:"

/**
 * The path a finished sign-in returns to, from the cookie the sign-in started with. Only keys of the
 * fixed list and a league's well-formed code resolve; any other value (a URL, a path, an unknown key)
 * gives undefined, so the cookie can never send someone to an address of its own.
 */
export function loginReturnPath(value: string | undefined): string | undefined {
  if (value?.startsWith(LEAGUE_PREFIX)) {
    const code = value.slice(LEAGUE_PREFIX.length)
    return LEAGUE_CODE_PATTERN.test(code) ? `${LOGIN_RETURNS.league}/${code}` : undefined
  }
  return Object.entries(LOGIN_RETURNS).find(([key]) => key === value)?.[1]
}

export const isLoginReturn = (value: string): value is LoginReturn =>
  loginReturnPath(value) !== undefined
