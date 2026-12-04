type LastSnapshot = { takenAt: Date; scoreVersion: number }

/**
 * - `due`: kayıt alınmalı.
 * - `not-due`: son kayıt güncel formülle alınmış ve sıradaki haftalık an gelmemiş.
 * - `pending-rescore`: kayıt alınmalı ama bazı oyuncuların puanı henüz güncel formülle hesaplanmadı;
 *   karışık sürümlü bir tur yazılmasın diye beklenir.
 */
export type SnapshotDecision = "due" | "not-due" | "pending-rescore"

type SnapshotSchedule = { weekday: number; hourUtc: number; minGapDays: number }

type SnapshotState = {
  last: LastSnapshot | null
  /** Puanı güncel formülden farklı bir sürümle yazılmış oyuncu sayısı. */
  unsettled: number
  now: Date
  scoreVersion: number
  schedule: SnapshotSchedule
}

const HOUR_MS = 60 * 60_000
const DAY_MS = 24 * HOUR_MS

type SnapshotCatchUp = { hoursBefore: number; maxWaitHours: number }

/** The latest weekly slot (weekday at the hour, UTC) at or before `now`. */
export function latestSnapshotSlot(now: Date, { weekday, hourUtc }: SnapshotSchedule): Date {
  const slot = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourUtc)
  )
  const daysBack = (now.getUTCDay() - weekday + 7) % 7
  slot.setUTCDate(slot.getUTCDate() - daysBack)
  if (slot.getTime() > now.getTime()) slot.setUTCDate(slot.getUTCDate() - 7)
  return slot
}

/** The first weekly slot after `last` that the schedule takes; what the site shows as the next update. */
export function nextSnapshotSlot(last: Date, schedule: SnapshotSchedule): Date {
  let slot = latestSnapshotSlot(last, schedule)
  do slot = new Date(slot.getTime() + 7 * DAY_MS)
  while (slot.getTime() - last.getTime() < schedule.minGapDays * DAY_MS)
  return slot
}

/**
 * While the refresh before the next weekly snapshot runs, its start: cards fetched before it are due, and the
 * snapshot waits for them. Null outside that window, or before the first snapshot.
 */
export function catchUpStart(
  now: Date,
  last: LastSnapshot | null,
  schedule: SnapshotSchedule,
  { hoursBefore, maxWaitHours }: SnapshotCatchUp
): Date | null {
  if (!last) return null
  const slot = nextSnapshotSlot(last.takenAt, schedule).getTime()
  const start = slot - hoursBefore * HOUR_MS
  return now.getTime() >= start && now.getTime() < slot + maxWaitHours * HOUR_MS
    ? new Date(start)
    : null
}

/** Puan ve sıra geçmişine yeni bir tur yazılıp yazılmayacağı. Tablo boşsa ilk tur hemen alınır. */
export function snapshotDecision({
  last,
  unsettled,
  now,
  scoreVersion,
  schedule
}: SnapshotState): SnapshotDecision {
  const due =
    last === null ||
    last.scoreVersion !== scoreVersion ||
    now.getTime() >= nextSnapshotSlot(last.takenAt, schedule).getTime()
  if (!due) return "not-due"
  return unsettled > 0 ? "pending-rescore" : "due"
}
