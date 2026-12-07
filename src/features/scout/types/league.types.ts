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
export type LeagueFace = { login: string; avatarUrl: string }

export type MyLeague = {
  code: string
  /** Matches the league's row in the public ranking. */
  boardKey: string
  name: string
  members: number
  /** The first members to join, oldest first; at most `LEAGUE_FACES`. */
  faces: LeagueFace[]
}

/** One row of the public league ranking. */
export type LeagueBoardEntry = {
  kind: "company" | "friend"
  /** The company's slug, or for a friend league a key that only its members' own list can match. */
  id: string
  name: string
  members: number
  /** Members with a verified account: how many people are really taking part. */
  verified: number
  /** The average of the best `LEAGUE_SCORE_TOP` members' points this month. */
  score: number
  rank: number
  /** The top members' faces; empty for a friend league. */
  faces: LeagueFace[]
  /** A friend league's top members as one letter each, so the row isn't empty without giving them away. */
  initials: string[]
  /** A company league's GitHub avatar, when its people link to one account. */
  logo: string | null
}

export type LeagueBoard = {
  month: string
  daysLeft: number
  entries: LeagueBoardEntry[]
}

export type CompanyLeagueMember = LeagueMember & {
  /** In because their GitHub profile names the company, rather than let in by a member. */
  viaGithub: boolean
}

/** A company's league as anyone sees it. */
export type CompanyLeague = {
  slug: string
  name: string
  /** The company's GitHub avatar when its people link to one account; null otherwise. */
  logo: string | null
  /** That GitHub account's login. */
  org: string | null
  month: string
  daysLeft: number
  verified: number
  members: CompanyLeagueMember[]
}

/** Where the signed-in person stands in one company's league; never cached between people. */
export type CompanyMembership = {
  /**
   * `github`: their GitHub profile names the company. `member`: a member let them in. `pending`: waiting for
   * one. `left`: GitHub puts them in but they asked to be left out. `none`: none of these.
   */
  state: "github" | "member" | "pending" | "left" | "none"
  /** A verified member can let people in. */
  canApprove: boolean
  /** Requests waiting, only for someone who can approve them. */
  requests: LeagueFace[]
}

/** One company on a player's profile; `slug` is set when the company has a league to link to. */
export type ProfileCompany = {
  name: string
  org: string | null
  logo: string | null
  slug: string | null
}

/** The companies a player's GitHub profile names, and the league the first one puts them in. */
export type PlayerCompanies = {
  league: PlayerCompanyLeague | null
  companies: ProfileCompany[]
}

/** The company league a player's GitHub profile puts them in, for their profile. */
export type PlayerCompanyLeague = {
  slug: string
  name: string
  logo: string | null
  rank: number
  members: number
}
