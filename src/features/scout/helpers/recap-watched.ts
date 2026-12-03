/** Where the browser remembers which recaps it has watched to the end, by `login:year`. */
const STORAGE_KEY = "gitscout-recap-watched"

const listeners = new Set<() => void>()

const recapKey = (login: string, year: number) => `${login.toLowerCase()}:${year}`

function readAll(): Record<string, true> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === "object" ? (parsed as Record<string, true>) : {}
  } catch {
    // Storage blocked or broken: nothing counts as watched, so nothing is given away.
    return {}
  }
}

/** Whether this browser has seen this recap's story through to its last screen. */
export function isRecapWatched(login: string, year: number): boolean {
  return readAll()[recapKey(login, year)] === true
}

/** Remembers that the story reached its last screen; quietly does nothing where storage is blocked. */
export function markRecapWatched(login: string, year: number): void {
  if (isRecapWatched(login, year)) return
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...readAll(), [recapKey(login, year)]: true })
    )
  } catch {
    // Without storage the previews simply stay hidden; the story itself works the same.
    return
  }
  for (const listener of listeners) listener()
}

/** Calls `onChange` whenever a recap is marked as watched in this tab. */
export function subscribeRecapWatched(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}
