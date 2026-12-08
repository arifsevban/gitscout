const storageKey = (login: string, year: number) =>
  `gitscout:recap-watched:${year}:${login.toLowerCase()}`

/** Whether this browser has already opened the person's story for the year; false where storage is blocked. */
export function hasWatchedRecap(login: string, year: number): boolean {
  try {
    return localStorage.getItem(storageKey(login, year)) !== null
  } catch {
    // Blocked storage reads as a first visit, so the menu plays the story as it did before.
    return false
  }
}

/** Remembers that the story was opened, so the menu opens the recap's page next time. */
export function rememberRecapWatched(login: string, year: number): void {
  try {
    localStorage.setItem(storageKey(login, year), "1")
  } catch {
    // Blocked or full storage: the menu keeps playing the story, which is only the old behaviour.
  }
}
