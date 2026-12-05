export type WeekGrid = { columns: number; size: number }

/**
 * The column count that draws `count` squares as large as a `width` × `height` box allows, so the grid
 * fills the box instead of sitting as a narrow block in its middle. Ties go to fewer columns.
 */
export function weekGrid(count: number, width: number, height: number, gap: number): WeekGrid {
  let best: WeekGrid = { columns: 7, size: 0 }
  for (let columns = 4; columns <= count; columns++) {
    const rows = Math.ceil(count / columns)
    const size = Math.min(
      (width - (columns - 1) * gap) / columns,
      (height - (rows - 1) * gap) / rows
    )
    if (size > best.size + 0.5) best = { columns, size }
  }
  return best
}
