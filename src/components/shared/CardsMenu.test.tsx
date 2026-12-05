import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { CardsMenu } from "@/components/shared/CardsMenu"
import { renderWithProviders } from "@/test/render"

describe("CardsMenu", () => {
  it("lists the three card showcases", async () => {
    renderWithProviders(<CardsMenu />, { route: { path: "/{-$lang}" }, initialPath: "/" })
    await userEvent.click(await screen.findByRole("button", { name: /Cards/ }))

    const items = await screen.findAllByRole("menuitem")
    expect(items.map((item) => item.getAttribute("href"))).toEqual([
      "/special-cards",
      "/hall-of-fame",
      "/github-stars"
    ])
  })

  it("marks the trigger active on one of its pages", async () => {
    renderWithProviders(<CardsMenu />, {
      route: { path: "/{-$lang}/hall-of-fame" },
      initialPath: "/hall-of-fame"
    })
    expect(await screen.findByRole("button", { name: /Cards/ })).toHaveAttribute(
      "data-status",
      "active"
    )
  })

  it("leaves the trigger plain elsewhere", async () => {
    renderWithProviders(<CardsMenu />, { route: { path: "/{-$lang}" }, initialPath: "/" })
    expect(await screen.findByRole("button", { name: /Cards/ })).not.toHaveAttribute("data-status")
  })
})
