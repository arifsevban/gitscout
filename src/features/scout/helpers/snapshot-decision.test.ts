import { describe, expect, it } from "vitest"

import {
  catchUpStart,
  latestSnapshotSlot,
  nextSnapshotSlot,
  snapshotDecision
} from "@/features/scout/helpers/snapshot-decision"

const schedule = { weekday: 1, hourUtc: 10, minGapDays: 5 }
const at = (iso: string) => new Date(iso)
// The second snapshot was taken on Friday 4 December 2026, off the Monday schedule.
const last = { takenAt: at("2026-12-04T10:00:49Z"), scoreVersion: 6 }
const base = { scoreVersion: 6, unsettled: 0, schedule }

describe("latestSnapshotSlot", () => {
  it("returns this Monday's slot once its hour has passed", () => {
    expect(latestSnapshotSlot(at("2026-12-14T10:30:00Z"), schedule)).toEqual(
      at("2026-12-14T10:00:00Z")
    )
  })

  it("returns last Monday's slot before this Monday's hour", () => {
    expect(latestSnapshotSlot(at("2026-12-14T09:59:00Z"), schedule)).toEqual(
      at("2026-12-07T10:00:00Z")
    )
  })
})

describe("nextSnapshotSlot", () => {
  it("skips a Monday that comes too soon after an off-schedule snapshot", () => {
    expect(nextSnapshotSlot(last.takenAt, schedule)).toEqual(at("2026-12-14T10:00:00Z"))
  })

  it("is the following Monday after an on-schedule snapshot", () => {
    expect(nextSnapshotSlot(at("2026-12-14T10:00:30Z"), schedule)).toEqual(
      at("2026-12-21T10:00:00Z")
    )
  })
})

describe("snapshotDecision", () => {
  it("takes the first snapshot at once when the table is empty", () => {
    expect(snapshotDecision({ ...base, now: at("2026-12-09T12:00:00Z"), last: null })).toBe("due")
  })

  it("does not take one on 7 December, three days after the last", () => {
    expect(snapshotDecision({ ...base, now: at("2026-12-07T11:00:00Z"), last })).toBe("not-due")
  })

  it("waits until Monday's hour", () => {
    expect(snapshotDecision({ ...base, now: at("2026-12-14T09:00:00Z"), last })).toBe("not-due")
  })

  it("takes one on 14 December from 10:00 UTC", () => {
    expect(snapshotDecision({ ...base, now: at("2026-12-14T10:00:00Z"), last })).toBe("due")
  })

  it("catches up later the same week if the Monday run failed", () => {
    expect(snapshotDecision({ ...base, now: at("2026-12-15T03:00:00Z"), last })).toBe("due")
  })

  it("does not wait when the formula version changed", () => {
    const old = { takenAt: at("2026-12-08T10:00:00Z"), scoreVersion: 5 }
    expect(snapshotDecision({ ...base, now: at("2026-12-09T12:00:00Z"), last: old })).toBe("due")
  })

  it("does not write while some players await rescoring", () => {
    const now = at("2026-12-14T10:00:00Z")
    expect(snapshotDecision({ ...base, now, last, unsettled: 3 })).toBe("pending-rescore")
  })

  it("ignores players awaiting rescoring when nothing is due", () => {
    const now = at("2026-12-08T12:00:00Z")
    expect(snapshotDecision({ ...base, now, last, unsettled: 3 })).toBe("not-due")
  })
})

describe("catchUpStart", () => {
  const catchUp = { hoursBefore: 12, maxWaitHours: 6 }
  const monday = { takenAt: at("2026-12-07T10:00:00Z"), scoreVersion: 7 }

  it("opens the given hours before the next slot", () => {
    expect(catchUpStart(at("2026-12-13T22:00:00Z"), monday, schedule, catchUp)).toEqual(
      at("2026-12-13T22:00:00Z")
    )
    expect(catchUpStart(at("2026-12-14T15:59:00Z"), monday, schedule, catchUp)).toEqual(
      at("2026-12-13T22:00:00Z")
    )
  })

  it("is closed before the window and once the wait is over", () => {
    expect(catchUpStart(at("2026-12-13T21:59:00Z"), monday, schedule, catchUp)).toBeNull()
    expect(catchUpStart(at("2026-12-14T16:00:00Z"), monday, schedule, catchUp)).toBeNull()
  })

  it("follows the skipped slot after an off-schedule snapshot", () => {
    // Friday 4 December is too close to Monday 7 December, so the window is the one before 14 December.
    expect(catchUpStart(at("2026-12-06T23:00:00Z"), last, schedule, catchUp)).toBeNull()
    expect(catchUpStart(at("2026-12-13T23:00:00Z"), last, schedule, catchUp)).toEqual(
      at("2026-12-13T22:00:00Z")
    )
  })

  it("has no window before the first snapshot", () => {
    expect(catchUpStart(at("2026-12-13T23:00:00Z"), null, schedule, catchUp)).toBeNull()
  })
})
