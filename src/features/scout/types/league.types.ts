import type { ListPlayer } from "@/features/scout/types/player.types"

export type LeagueMember = {
  login: string
  player: ListPlayer
  /** This month's points; null until GitHub has answered once. */
  points: number | null
  rank: number
}

/** A league as anyone with its link sees it; nothing here depends on who is looking. */
export type League = {
  code: string
  name: string
  ownerLogin: string
  /** The oldest member after the founder, who takes over if they leave; null when they are alone. */
  successor: { login: string; name: string } | null
  /** First day of the current month, YYYY-MM-DD. */
  month: string
  daysLeft: number
  full: boolean
  members: LeagueMember[]
  /** Names of last month's winners. */
  champions: string[]
}

/** A member's face in the league list. */
type LeagueFace = { login: string; avatarUrl: string }

export type MyLeague = {
  code: string
  name: string
  members: number
  /** The first members to join, oldest first; at most `LEAGUE_FACES`. */
  faces: LeagueFace[]
}
