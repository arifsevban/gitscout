/**
 * Bump whenever the cards, README badges or link previews are redrawn: layout, colors, fonts or the texts on
 * them. Drawn images are kept for a week, also across deployments, so without a bump the old design stays.
 * Preview images are also cached by their address (on the CDN and by X, LinkedIn and others).
 */
export const OG_DESIGN_VERSION = 2

/**
 * The `v` value of a preview image's address: the design version, then what changes the picture
 * (a card's refresh time, or the week for a top page). Pages and image routes build it the same way.
 */
export function ogVersion(...stamps: number[]): string {
  return `${OG_DESIGN_VERSION}.${Math.max(...stamps)}`
}

const WEEK_MS = 7 * 24 * 60 * 60_000

/** Top pages' previews change once a week, however often their ranking does. */
export function weekStamp(now = Date.now()): number {
  return Math.floor(now / WEEK_MS)
}
