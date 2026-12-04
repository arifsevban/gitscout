import { z } from "zod"

import { RECAP_YEAR } from "@/constants/recap.constants"

/** GitHub kullanıcı adı biçimi; harf farkını veritabanı fonksiyonu birleştirir. */
const LOGIN = "[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}"

/** Pages whose own address is the whole path. */
const FIXED_PAGES = [
  "leaderboard",
  "about",
  "special-cards",
  "recap",
  "history",
  "risers",
  "thanks",
  "login",
  "settings",
  "top",
  "top/\\[page\\]",
  "league",
  "league/\\[code\\]"
].join("|")

/**
 * The site's page paths: an optional language prefix, then a fixed page, a duel, a profile or a profile's year
 * recap. The query string is
 * never sent, and paths outside the list (404s, random requests) aren't recorded. A league's code is its invite
 * and a top page's segment is free text, so both arrive as placeholders (see `analyticsPath`).
 */
const PAGE_PATH = new RegExp(
  `^(?=/)(?:/(?:tr|en))?(?:/(?:${FIXED_PAGES}|vs(?:/${LOGIN}/${LOGIN})?|u/${LOGIN}(?:/recap)?))?/?$`
)

export const pagePathSchema = z.string().max(2048).regex(PAGE_PATH)

// Only real GitHub logins; the database also drops events whose login isn't a registered player.
const login = z.string().regex(new RegExp(`^${LOGIN}$`))

/** Error codes a failed card request reports; anything else is sent as `other`. */
export const CARD_FAILURE_REASONS = [
  "github:not-found",
  "github:rate-limit",
  "github:missing-token",
  "github:request",
  "limit:too-many-requests",
  "limit:ip-lookups",
  "other"
] as const

/** Where a card was shared from its menu. */
export const CARD_SHARE_TARGETS = ["whatsapp", "x", "linkedin", "link", "challenge"] as const

/** Where a year recap was shared: the phone's share sheet, X, LinkedIn or its copied text. */
const RECAP_SHARE_TARGETS = ["native", "x", "linkedin", "copy"] as const

/** How an invite to a top page or a league left the page. */
const INVITE_VIAS = ["native", "copy_link", "copy_message"] as const

/** Where a GitHub sign-in was started from. */
const SIGN_IN_PLACEMENTS = [
  "login",
  "settings",
  "season",
  "league",
  "league_invite",
  "card_reveal"
] as const

export type SignInPlacement = (typeof SIGN_IN_PLACEMENTS)[number]

/** A recap's year: only the current one, so made-up years can't add rows. */
const recapYear = z.literal(RECAP_YEAR)

/** The recap story's screens, each of which can be saved as an image from inside the story. */
const RECAP_IMAGES = [
  "open",
  "volume",
  "month",
  "weekday",
  "rhythm",
  "career",
  "languages",
  "place",
  "rival",
  "summary"
] as const

/**
 * Sitenin özel olayları. Çerez ve kişisel veri yok; yalnızca zaten herkese açık GitHub kullanıcı adları,
 * hata kodları ve hangi butona basıldığı gider.
 */
export const analyticsEventSchema = z.discriminatedUnion("name", [
  z.object({ name: z.literal("card_requested"), login }),
  z.object({ name: z.literal("card_request_failed"), reason: z.enum(CARD_FAILURE_REASONS) }),
  z.object({ name: z.literal("card_downloaded"), login }),
  z.object({ name: z.literal("card_shared"), login, target: z.enum(CARD_SHARE_TARGETS) }),
  z.object({
    name: z.literal("duel_shared"),
    left: login,
    right: login,
    via: z.enum(["image", "link", "x", "linkedin", "native"])
  }),
  z.object({
    name: z.literal("github_star_clicked"),
    placement: z.enum(["header", "hero"])
  }),
  z.object({ name: z.literal("sign_in_started"), placement: z.enum(SIGN_IN_PLACEMENTS) }),
  z.object({ name: z.literal("recap_story_opened"), login, year: recapYear }),
  // The story reached its last screen; skipping ahead with the arrows counts.
  z.object({ name: z.literal("recap_finale_reached"), login, year: recapYear }),
  z.object({
    name: z.literal("recap_image_downloaded"),
    login,
    year: recapYear,
    image: z.enum(RECAP_IMAGES)
  }),
  z.object({
    name: z.literal("recap_shared"),
    login,
    year: recapYear,
    target: z.enum(RECAP_SHARE_TARGETS)
  }),
  // A league's code is its invite, so only the kind of page goes out, never which one.
  z.object({
    name: z.literal("invite_shared"),
    kind: z.enum(["top", "league"]),
    via: z.enum(INVITE_VIAS)
  }),
  // Someone opened a challenge link; `login` is the player who sent it.
  z.object({ name: z.literal("challenge_opened"), login }),
  z.object({
    name: z.literal("readme_badge_copied"),
    login,
    via: z.enum(["prompt", "markdown"]),
    // Boy seçimi sonradan geldi; eski sekmelerden gelen olaylar boysuz kalabilir.
    size: z.enum(["mini", "medium", "full"]).optional(),
    locale: z.enum(["en", "tr"]).optional()
  })
])

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>
