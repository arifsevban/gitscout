import { LAST_LEAGUE_STORAGE_KEY } from "@/constants/league.constants"

/** The league shown last time, or null. Storage can throw where it is blocked; nothing is known then. */
export function readLastLeague(): string | null {
  try {
    return localStorage.getItem(LAST_LEAGUE_STORAGE_KEY)
  } catch {
    // Blocked storage only costs the early request; the table still loads after the list.
    return null
  }
}

/** Remembers the league to show next time, or forgets it once the person has none. */
export function rememberLastLeague(code: string | null): void {
  try {
    if (code) localStorage.setItem(LAST_LEAGUE_STORAGE_KEY, code)
    else localStorage.removeItem(LAST_LEAGUE_STORAGE_KEY)
  } catch {
    // Blocked or full storage: the next visit just waits for the list, as without this.
  }
}
