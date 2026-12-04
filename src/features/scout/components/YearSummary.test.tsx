import { fireEvent, screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { YearSummary } from "@/features/scout/components/YearSummary"
import { renderWithProviders } from "@/test/render"

const year = { commits: 0, prs: 1, reviews: 0, issues: 0, activeDays: 3, longestStreak: 1 }

it("draws the weekly line and names the hovered week", () => {
  renderWithProviders(<YearSummary year={{ ...year, weeklyTotals: [0, 2, 5] }} />)

  const chart = screen.getByRole("img")
  chart.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect
  fireEvent.pointerMove(chart, { clientX: 100 })

  expect(screen.getByText(/this week · 5/i)).toBeInTheDocument()
})

it("draws a flat baseline for a year without contributions", () => {
  renderWithProviders(<YearSummary year={{ ...year, weeklyTotals: [0, 0, 0] }} />)

  expect(
    screen.getByRole("img", { name: /no contributions in the last year/i })
  ).toBeInTheDocument()
})
