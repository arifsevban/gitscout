export type WeekGrid = { columns: number; size: number }

/**
 * The column count that draws `count` squares as large as a `width` × `height` box allows, so the grid
 * fills the box instead of sitting as a narrow block in its middle. Ties go to fewer columns. Squares never
 * grow past `maxSize`; more columns then fill the width.
 */
export function weekGrid(
  count: number,
  width: number,
  height: number,
  gap: number,
  maxSize = Number.POSITIVE_INFINITY
): WeekGrid {
  let best: WeekGrid = { columns: 7, size: 0 }
  for (let columns = 4; columns <= count; columns++) {
    const rows = Math.ceil(count / columns)
    const size = Math.min(
      (width - (columns - 1) * gap) / columns,
      (height - (rows - 1) * gap) / rows
    )
    if (size > best.size + 0.5) best = { columns, size }
  }
  if (best.size <= maxSize) return best
  // Capped smaller than the room allows: as many columns as fit at that size, stretched to the full width.
  const columns = Math.min(count, Math.floor((width + gap) / (maxSize + gap)))
  return { columns, size: Math.min(best.size, (width - (columns - 1) * gap) / columns) }
}
