import type { ReactNode } from "react"

import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { DreamTeamPrompts } from "@/features/scout/components/DreamTeamSection"
import * as m from "@/paraglide/messages.js"

const viewer = vi.hoisted(() => ({ login: null as string | null }))

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>
}))

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: () => ({ data: viewer.login ? { login: viewer.login } : null })
}))

const owner = { login: "octocat" }

describe("DreamTeamPrompts", () => {
  it("invites a visitor to build their own team and shows the league", () => {
    viewer.login = null
    render(<DreamTeamPrompts owner={owner} hasDreamTeam />)
    expect(screen.getByText(m.dream_team_prompt_visitor())).toBeTruthy()
    expect(screen.getByText(m.league_title())).toBeTruthy()
  })

  it("asks the owner without a team to build one", () => {
    viewer.login = "octocat"
    render(<DreamTeamPrompts owner={owner} hasDreamTeam={false} />)
    expect(screen.getByText(m.dream_team_empty_own())).toBeTruthy()
  })

  it("shows only the league to an owner who already has a team", () => {
    viewer.login = "octocat"
    render(<DreamTeamPrompts owner={owner} hasDreamTeam />)
    expect(screen.queryByText(m.dream_team_title())).toBeNull()
    expect(screen.getByText(m.league_title())).toBeTruthy()
  })
})
