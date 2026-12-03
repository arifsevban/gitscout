/** The video's size: a phone story, 9:16, as Instagram, TikTok and X expect it. */
export const SEASON_VIDEO_SIZE = { width: 1080, height: 1920 } as const
/** The story frame the video's still screens are drawn in; captured at twice this for the video. */
export const SEASON_VIDEO_FRAME = { width: 540, height: 960 } as const
export const SEASON_VIDEO_FPS = 30
export const SEASON_VIDEO_BITRATE = 6_000_000
/**
 * Anything smaller is a broken recording, not a video: a 2-second test clip is already about 120 KB and a
 * full story about 15 MB.
 */
export const MIN_VIDEO_BYTES = 50_000

/** Each screen's time on screen, the last one's (card and address) and the cross-fade between them. */
const SCREEN_MS = 2600
const LAST_SCREEN_MS = 3600
export const SEASON_VIDEO_FADE_MS = 350

/**
 * MP4 types to record in, best first. H.264 High at level 4.0 covers 1080×1920 at 30 fps; the plainer
 * ones are for browsers that only answer to a shorter type. WebM is left out on purpose: story apps reject it.
 */
const MP4_TYPES = [
  "video/mp4;codecs=avc1.640028",
  "video/mp4;codecs=avc1.4d0028",
  "video/mp4;codecs=avc1",
  "video/mp4"
] as const

/** The first MP4 type the browser can record, or null when it can record none. */
export function pickVideoType(isTypeSupported: (type: string) => boolean): string | null {
  return MP4_TYPES.find((type) => isTypeSupported(type)) ?? null
}

export type VideoSegment = { start: number; end: number }

/** When each screen starts and ends in the video, in milliseconds, and the video's length. */
export function videoTimeline(screens: number): { segments: VideoSegment[]; total: number } {
  const segments: VideoSegment[] = []
  let start = 0
  for (let index = 0; index < screens; index++) {
    const end = start + (index === screens - 1 ? LAST_SCREEN_MS : SCREEN_MS)
    segments.push({ start, end })
    start = end
  }
  return { segments, total: start }
}

/** The screen showing at `time`, how far into it the video is (0-1) and how far its fade-in is (0-1). */
export function videoMoment(
  segments: readonly VideoSegment[],
  time: number
): { index: number; progress: number; fade: number } {
  const last = segments.length - 1
  const found = segments.findIndex((segment) => time < segment.end)
  const index = found === -1 ? last : found
  const segment = segments[index]
  if (!segment) return { index: 0, progress: 0, fade: 1 }
  const elapsed = Math.max(0, time - segment.start)
  const length = segment.end - segment.start
  return {
    index,
    progress: Math.min(1, elapsed / length),
    // The first screen opens the video; it has nothing to fade from.
    fade: index === 0 ? 1 : Math.min(1, elapsed / SEASON_VIDEO_FADE_MS)
  }
}

export function videoFileName(login: string, year: number): string {
  return `gitscout-${login.toLowerCase()}-${year}.mp4`
}

/** A single story screen's file name: the player, the year and which screen it is. */
export function storyScreenFileName(login: string, year: number, kind: string): string {
  return `gitscout-${login.toLowerCase()}-${year}-${kind}.png`
}

/** Phones that can share files get the share sheet; everything else downloads the screen. */
export function shouldShareScreen(canShareFiles: boolean, coarsePointer: boolean): boolean {
  return canShareFiles && coarsePointer
}
