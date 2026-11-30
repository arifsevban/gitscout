import { describe, expect, it } from "vitest"

import { LANGUAGE_SLUGS } from "@/features/scout/constants/language.constants"
import { countryFromSlug } from "@/features/scout/helpers/country-pages"
import {
  countPlayerLanguages,
  languageFromSlug,
  LANGUAGES,
  mainLanguageNames,
  playerLanguages,
  playersByLanguage,
  rankedLanguages
} from "@/features/scout/helpers/player-language"
import type { ListPlayer, ScoredPlayer } from "@/features/scout/types/player.types"

const players = [
  { login: "a", languages: ["TypeScript", "HTML", "Go"] },
  { login: "b", languages: ["Go"] },
  { login: "c" }
] as ListPlayer[]

describe("language slugs", () => {
  it("round-trips, whatever the casing", () => {
    for (const language of LANGUAGES) {
      expect(languageFromSlug(LANGUAGE_SLUGS[language])).toBe(language)
    }
    expect(languageFromSlug("CSharp")).toBe("C#")
    expect(languageFromSlug("html")).toBeUndefined()
  })

  it("are unique and never shadowed by a country, since both live under /top", () => {
    expect(new Set(Object.values(LANGUAGE_SLUGS)).size).toBe(LANGUAGES.length)
    for (const slug of Object.values(LANGUAGE_SLUGS)) expect(countryFromSlug(slug)).toBeUndefined()
  })
})

describe("player languages", () => {
  it("keeps only the languages with a big enough share", () => {
    const positionBreakdown: ScoredPlayer["positionBreakdown"] = {
      repoCount: 3,
      pythonAsData: false,
      roles: [],
      languages: [
        { name: "Go", group: "Backend", share: 0.75, repos: 4 },
        { name: "C", group: "Systems", share: 0.2, repos: 1 },
        { name: "HTML", group: "Frontend", share: 0.05, repos: 2 }
      ]
    }
    expect(mainLanguageNames({ positionBreakdown })).toEqual(["Go", "C"])
  })

  it("skips markup and players without languages", () => {
    expect(players.map((player) => playerLanguages(player))).toEqual([
      ["TypeScript", "Go"],
      ["Go"],
      []
    ])
  })

  it("keeps the share order, which differs from the fixed one", () => {
    expect(rankedLanguages({ languages: ["Go", "HTML", "TypeScript"] })).toEqual([
      "Go",
      "TypeScript"
    ])
    expect(rankedLanguages({})).toEqual([])
  })

  it("groups in list order and counts the biggest first", () => {
    expect(
      playersByLanguage(players)
        .get("Go")
        ?.map((player) => player.login)
    ).toEqual(["a", "b"])
    expect(countPlayerLanguages(players)).toEqual([
      { language: "Go", count: 2 },
      { language: "TypeScript", count: 1 }
    ])
  })
})
