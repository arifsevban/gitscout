import { describe, expect, it } from "vitest"

import { COMPANY_LEAGUE_MIN } from "@/constants/league.constants"

import { isListedCompany } from "@/features/scout/helpers/company-listing"

const people = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ login: `dev${index}` }))
const nobody = () => false

describe("isListedCompany", () => {
  it("lists a company once enough people name it", () => {
    expect(isListedCompany(people(COMPANY_LEAGUE_MIN), nobody)).toBe(true)
  })

  it("leaves a small company without verified members off the list", () => {
    expect(isListedCompany(people(COMPANY_LEAGUE_MIN - 1), nobody)).toBe(false)
  })

  it("lists a one-person company when that person is verified", () => {
    expect(isListedCompany(people(1), (login) => login === "dev0")).toBe(true)
  })

  it("lists a small company when any one member is verified", () => {
    expect(isListedCompany(people(3), (login) => login === "dev2")).toBe(true)
  })
})
