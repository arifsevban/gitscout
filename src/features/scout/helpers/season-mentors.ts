import type { Language } from "@/features/scout/constants/language.constants"
import { STAT_ORDER } from "@/features/scout/constants/scoring.constants"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { rankedLanguages } from "@/features/scout/helpers/player-language"
import type { ListPlayer, Rarity, StatKey } from "@/features/scout/types/player.types"

/** One suggested developer to follow, and why they were picked. */
export type SeasonMentor = {
  player: ListPlayer
  /** Languages both write, the mentor's order. */
  shared: Language[]
  /** The stats both are strongest in, the player's order; what "the same way of working" means here. */
  sharedStrengths: StatKey[]
}

/**
 * The screen's suggestions: who to follow, and for a gold card the one stat they are picked for (null for
 * bronze and silver, whose mentors are simply further along).
 */
export type SeasonMentors = { focus: StatKey | null; list: SeasonMentor[] }

const NO_MENTORS: SeasonMentors = { focus: null, list: [] }

/** The two lower tiers get people further along to follow. */
const LOWER_TIERS: readonly Rarity[] = ["bronze", "silver"]

/**
 * A gold card gets suggestions only for a clear gap: rated under this (an elite card is on its way already),
 * with a stat at or under FOCUS_WEAK_UPTO that can be worked on (seniority only measures time).
 */
const GOLD_BELOW = 85
const FOCUS_WEAK_UPTO = 65
/** Someone suggested for a gold card's weak stat is at least this strong in it, whatever their rating. */
const FOCUS_STRONG_FROM = 80
/** For a gold card's weak stat, the match weighs the languages and how strong the person is in that stat. */
const FOCUS_WEIGHTS = { languages: 0.6, stat: 0.4 }

/** A mentor is at least this far ahead in rating; how far beyond that doesn't matter, the match does. */
const MIN_LEAD = 5

/** How many people the screen suggests. */
const MENTOR_COUNT = 5

/** Shared languages shown per mentor. */
const MAX_SHARED = 3

/** Each card's strongest stats compared for the shared strengths line. */
const TOP_STATS = 3

/** Fewer than this is no list: one person may have nothing to follow (no blog, no posts). */
const MIN_MENTORS = 2

/** Among the closest matches within this share of the best one, the pick rotates by the player's name. */
const NEAR_BEST = 0.85
/** At most this many near-best matches share the rotation, so the pick stays a close match. */
const ROTATION = 3

/** Someone from the player's own country is picked over the best match anywhere while this close to it. */
const LOCAL_NEAR_BEST = 0.75

/** Weights of the match among cards of the same field: the languages above all, then the way of working. */
const WEIGHTS = { languages: 0.7, style: 0.3 }

/** A language match below this (0 to 1) is no match, however good the rest. */
const MIN_LANGUAGE_MATCH = 0.4

/** A language's weight by its place in a list, biggest share first: 1, 1/2, 1/3… */
const rankWeight = (index: number) => 1 / (index + 1)

/**
 * How well two language lists match, by share order on both sides (biggest share first): the cosine of the
 * two lists weighted 1, 1/2, 1/3… So the same main language counts most, the same order scores 1, and a
 * mentor's languages the player doesn't write pull the match down as much as missing ones.
 */
function languageMatch(mine: readonly Language[], theirs: readonly Language[]): number {
  if (mine.length === 0 || theirs.length === 0) return 0
  const norm = (list: readonly Language[]) =>
    Math.hypot(...list.map((_language, index) => rankWeight(index)))
  let dot = 0
  mine.forEach((language, index) => {
    const at = theirs.indexOf(language)
    if (at >= 0) dot += rankWeight(index) * rankWeight(at)
  })
  return dot / (norm(mine) * norm(theirs))
}

/** A card's strongest stats, strongest first. Seniority only measures time passed, so it is left out. */
const topStats = (player: ListPlayer) =>
  STAT_ORDER.filter((key) => key !== "exp")
    .sort((a, b) => player.stats[b].value - player.stats[a].value)
    .slice(0, TOP_STATS)

/** How alike two cards' six stats are in shape, whatever their level: -1 to 1. */
function styleMatch(a: ListPlayer, b: ListPlayer): number {
  const centred = (player: ListPlayer) => {
    const values = STAT_ORDER.map((key) => player.stats[key].value)
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    return values.map((value) => value - mean)
  }
  const x = centred(a)
  const y = centred(b)
  const dot = x.reduce((sum, value, index) => sum + value * (y[index] ?? 0), 0)
  const size = Math.hypot(...x) * Math.hypot(...y)
  return size === 0 ? 0 : dot / size
}

/** A small stable number from a name, so a player keeps the same picks on every visit. */
function nameHash(login: string): number {
  let hash = 0
  for (const char of login.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

type Candidate = {
  player: ListPlayer
  score: number
  style: number
  shared: Language[]
  languages: number
}

/** A gold card's weakest stat that can be worked on, when the card isn't elite and the gap is clear. */
function goldFocus(player: ListPlayer): StatKey | null {
  if (player.rarity !== "gold" || player.ovr >= GOLD_BELOW) return null
  const weakest = STAT_ORDER.filter((key) => key !== "exp").sort(
    (a, b) => player.stats[a].value - player.stats[b].value
  )[0]
  return weakest && player.stats[weakest].value <= FOCUS_WEAK_UPTO ? weakest : null
}

/**
 * Developers a card can follow and learn from, in the same field and writing the player's main language,
 * ranked by how well the languages match in share order. A bronze or silver card gets people further along
 * (by any amount past a few points), also matched on the way they work (the shape of their six stats). A gold
 * card under 85 with a clear gap gets people strong in that one stat, whatever their rating; other gold cards
 * and icons get none. Someone from the player's own country comes first while nearly as good a match as
 * anyone, and among close matches the pick rotates by the player's name, so a field's best-known card isn't
 * everyone's suggestion. Empty without known languages or when fewer than two fit; the screen is then left out.
 */
export function seasonMentors(player: ListPlayer, all: readonly ListPlayer[]): SeasonMentors {
  const lower = LOWER_TIERS.includes(player.rarity)
  const focus = lower ? null : goldFocus(player)
  if (!lower && !focus) return NO_MENTORS
  const self = player.login.toLowerCase()
  const mine = rankedLanguages(player)
  const country = playerCountry(player)
  const mineTop = topStats(player)

  // Without known languages there is nothing to match on, so the screen is left out.
  const main = mine[0]
  if (!main) return NO_MENTORS
  // Only the same field (a Frontend card is never sent to a Backend one), writing the main language, a real
  // match on the languages overall, and either further along (bronze, silver) or strong in the gold card's
  // weak stat, whatever their rating.
  const candidates: Candidate[] = all
    .filter(
      (other) =>
        other.login.toLowerCase() !== self &&
        other.position === player.position &&
        rankedLanguages(other).includes(main) &&
        (focus
          ? other.stats[focus].value >= FOCUS_STRONG_FROM
          : other.ovrExact >= player.ovrExact + MIN_LEAD)
    )
    .map((other) => {
      const theirs = rankedLanguages(other)
      const languages = languageMatch(mine, theirs)
      const style = styleMatch(player, other)
      const score = focus
        ? FOCUS_WEIGHTS.languages * languages +
          (FOCUS_WEIGHTS.stat * other.stats[focus].value) / 100
        : WEIGHTS.languages * languages + WEIGHTS.style * Math.max(0, style)
      const shared = theirs.filter((language) => mine.includes(language))
      return { player: other, score, style, shared, languages }
    })
    .filter((candidate) => candidate.languages >= MIN_LANGUAGE_MATCH)

  const hash = nameHash(player.login)
  const taken = new Set<string>()
  const pickFrom = (pool: readonly Candidate[]): Candidate | undefined => {
    const open = pool
      .filter((candidate) => !taken.has(candidate.player.login.toLowerCase()))
      .sort((a, b) => b.score - a.score)
    const best = open[0]
    if (!best) return undefined
    const near = open.filter((candidate) => candidate.score >= best.score * NEAR_BEST)
    return near.slice(0, ROTATION)[hash % Math.min(ROTATION, near.length)]
  }

  const picks: Candidate[] = []
  while (picks.length < MENTOR_COUNT) {
    const global = pickFrom(candidates)
    if (!global) break
    const local = country
      ? pickFrom(
          candidates.filter(
            (candidate) =>
              playerCountry(candidate.player) === country &&
              candidate.score >= global.score * LOCAL_NEAR_BEST
          )
        )
      : undefined
    const pick = local ?? global
    taken.add(pick.player.login.toLowerCase())
    picks.push(pick)
  }
  if (picks.length < MIN_MENTORS) return NO_MENTORS

  // In pick order: the player's own country first while it is as good a match, then the rest.
  return {
    focus,
    list: picks.map((candidate) => ({
      player: candidate.player,
      shared: candidate.shared.slice(0, MAX_SHARED),
      sharedStrengths: mineTop.filter((key) => topStats(candidate.player).includes(key)).slice(0, 2)
    }))
  }
}
