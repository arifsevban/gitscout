import { describe, expect, it } from "vitest"

import {
  hideableColumnOf,
  parseHiddenColumns,
  serializeHiddenColumns
} from "@/features/scout/helpers/hidden-columns"

describe("parseHiddenColumns", () => {
  it("hides nothing by default", () => {
    expect(parseHiddenColumns({ hide: undefined, sort: "ovr" })).toEqual([])
  })

  it("keeps the fixed order and never hides the name or the score", () => {
    expect(parseHiddenColumns({ hide: "stats, role,name,ovr", sort: "ovr" })).toEqual([
      "role",
      "stats"
    ])
  })

  it("hides the languages, which nothing sorts by", () => {
    expect(parseHiddenColumns({ hide: "language", sort: "position" })).toEqual(["language"])
  })

  it("keeps the sorted column visible", () => {
    expect(parseHiddenColumns({ hide: "role,stats", sort: "act" })).toEqual(["role"])
    expect(parseHiddenColumns({ hide: "role,stats", sort: "position" })).toEqual(["stats"])
    expect(parseHiddenColumns({ hide: "role,stats", sort: "followers" })).toEqual(["role", "stats"])
  })
})

describe("hideableColumnOf", () => {
  it("groups the six stats and leaves always visible columns out", () => {
    expect(hideableColumnOf("exp")).toBe("stats")
    expect(hideableColumnOf("position")).toBe("role")
    expect(hideableColumnOf("ovr")).toBeUndefined()
    expect(hideableColumnOf("stars")).toBeUndefined()
  })
})

describe("serializeHiddenColumns", () => {
  it("drops the parameter when nothing is hidden", () => {
    expect(serializeHiddenColumns([])).toBeUndefined()
    expect(serializeHiddenColumns(["role", "stats"])).toBe("role,stats")
  })
})
