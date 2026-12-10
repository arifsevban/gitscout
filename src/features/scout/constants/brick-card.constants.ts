/** Colors of the brick card: the classic toy-brick colors on a pale sky. */
export const BRICK_COLORS = {
  sky: "#dcecf9",
  red: "#c8302b",
  blue: "#2152b5",
  yellow: "#f2d34a",
  green: "#4f9a4a",
  white: "#f4f4f4",
  /** Print on light bricks. */
  darkInk: "#1b2a34",
  /** Print on the yellow brick. */
  yellowInk: "#3a2c00"
} as const

/** Colors a portrait may be built from; each card keeps only the seven it uses most. */
export const BRICK_PALETTE = [
  BRICK_COLORS.white,
  BRICK_COLORS.red,
  BRICK_COLORS.blue,
  BRICK_COLORS.yellow,
  BRICK_COLORS.green,
  "#2b2b2b",
  "#454a52",
  "#8a9099",
  "#7a4a2a",
  "#b5835a",
  "#e3c99a",
  "#f0c08a",
  "#1f2f5a"
] as const

/** One stud's cell on the big bricks, and the stud's own size in it, in px. */
export const STUD = 20
export const STUD_W = 10
export const STUD_H = 5

/** Cells across the portrait, and each cell's size in px. */
export const BRICK_GRID = 20
export const MOSAIC_CELL = 12

/** Bricks are at most this many studs long. */
export const MAX_BRICK_STUDS = 4
