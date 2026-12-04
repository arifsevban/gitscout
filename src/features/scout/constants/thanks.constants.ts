/** A person thanked on the thanks page; every one of them already has a Gitscout card. */
export type ThanksPerson = {
  login: string
  name: string
  /** GitHub user id, for a stable avatar URL that survives a login rename. */
  githubId: number
}

const PEOPLE = {
  enderahmetyurt: { login: "enderahmetyurt", name: "Ender Ahmet Yurt", githubId: 447588 },
  ohualtex: { login: "Ohualtex", name: "Miraç Duran", githubId: 230626673 },
  erkamyaman: { login: "erkamyaman", name: "erKam", githubId: 88717125 },
  ozankonuskan: { login: "OzanKonuskan", name: "Ozan Konuşkan", githubId: 9309882 },
  f: { login: "f", name: "Fatih Kadir Akın", githubId: 196477 },
  muhammetsk: { login: "muhammetsk", name: "Muhammet ŞIK", githubId: 22572902 }
} as const satisfies Record<string, ThanksPerson>

export type ThanksMilestoneId = "pr" | "issue" | "coffee" | "verified"

/**
 * The first person outside the maintainer to do each thing; dates are UTC calendar days. The coffee has
 * no date because Buy Me a Coffee's public page does not show one.
 */
export const THANKS_MILESTONES: { id: ThanksMilestoneId; person: ThanksPerson; date?: string }[] = [
  { id: "pr", person: PEOPLE.enderahmetyurt, date: "2026-11-25" },
  { id: "issue", person: PEOPLE.erkamyaman, date: "2026-11-25" },
  { id: "verified", person: PEOPLE.ozankonuskan, date: "2026-11-26" },
  { id: "coffee", person: PEOPLE.enderahmetyurt }
]

/** Merged pull requests per contributor, most first. Update by hand when a new PR is merged. */
export const THANKS_CONTRIBUTORS: { person: ThanksPerson; prs: number }[] = [
  { person: PEOPLE.enderahmetyurt, prs: 5 },
  { person: PEOPLE.ohualtex, prs: 4 }
]

export type ThanksIdeaId = "readme-badge" | "og-images" | "github-login" | "player-form"

export type ThanksIdea = {
  id: ThanksIdeaId
  /** GitHub issue number; ideas shared elsewhere (e.g. on X) have none. */
  issue?: number
}

/** People whose ideas shipped, one row per person. */
export const THANKS_IDEAS: { person: ThanksPerson; ideas: ThanksIdea[] }[] = [
  { person: PEOPLE.f, ideas: [{ id: "readme-badge" }, { id: "og-images" }] },
  { person: PEOPLE.erkamyaman, ideas: [{ id: "github-login", issue: 7 }] },
  { person: PEOPLE.enderahmetyurt, ideas: [{ id: "player-form", issue: 11 }] }
]

/** Buy Me a Coffee supporters who left their name public; private supporters are never listed. */
export const THANKS_SUPPORTERS: ThanksPerson[] = [
  PEOPLE.enderahmetyurt,
  PEOPLE.muhammetsk,
  PEOPLE.ozankonuskan
]
