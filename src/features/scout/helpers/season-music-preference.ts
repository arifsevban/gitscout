import { SEASON_MUSIC_STORAGE_KEY } from "@/features/scout/constants/season-music.constants"

/** Whether the person turned the music on before. Off by default, and off where storage is blocked. */
export function readMusicPreference(): boolean {
  try {
    return localStorage.getItem(SEASON_MUSIC_STORAGE_KEY) === "on"
  } catch {
    // Blocked storage only means the story starts silent, as it does on a first visit.
    return false
  }
}

/** Remembers the person's choice for the next story. */
export function rememberMusicPreference(enabled: boolean): void {
  try {
    if (enabled) localStorage.setItem(SEASON_MUSIC_STORAGE_KEY, "on")
    else localStorage.removeItem(SEASON_MUSIC_STORAGE_KEY)
  } catch {
    // Blocked or full storage: the choice holds for this story and is asked again next time.
  }
}
