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

const DAY_MS = 24 * 60 * 60_000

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
