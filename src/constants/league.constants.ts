/** The code in a league's link: random and unguessable, since it is the only way in. */
export const LEAGUE_CODE_LENGTH = 10
/** No 0/o, 1/i/l: the code stays readable when copied by hand. */
export const LEAGUE_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
export const LEAGUE_CODE_PATTERN = /^[2-9a-hjkmnp-z]{10}$/

export const LEAGUE_LIMITS = { members: 20, perAccount: 3 } as const

/** Members whose avatars stand next to a league in the person's own list. */
export const LEAGUE_FACES = 5

/** Contributions counted per day: a burst of empty commits can't win a month. */
export const LEAGUE_DAILY_CAP = 10

/** Where the browser remembers the league shown on the league page, to ask for its table early. */
export const LAST_LEAGUE_STORAGE_KEY = "gs-last-league"
