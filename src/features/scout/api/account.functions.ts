import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { purgePlayerPages } from "@/lib/cdn-cache"

import {
  dismissAccountProfileSetup,
  updateAccountBirthDate,
  updateAccountCountry,
  updateAccountProfileDetails
} from "@/features/scout/api/account-store"
import { markListStale } from "@/features/scout/api/list-cache"
import { requireEligibleViewer, requireViewer } from "@/features/scout/api/viewer-guard"
import { COUNTRIES } from "@/features/scout/constants/player-country.constants"
import { ageOn } from "@/features/scout/helpers/birthday"
import { isGithubStar } from "@/features/scout/helpers/github-star"
import { profileDetailsSchema } from "@/features/scout/schemas/profile.schema"

/** Aynı kişinin ülke değişiklikleri arasında en az bu kadar saniye geçer. */
const COUNTRY_UPDATE_INTERVAL_SECONDS = 10

const updateCountrySchema = z.object({ country: z.enum(COUNTRIES).nullable() })

/**
 * Giriş yapmış ve onaylı kişinin ülkesini değiştirir; `null` seçimi kaldırır. Kim olduğu yalnızca sunucudaki
 * oturum çerezinden okunur: istekte kullanıcı adı ya da kimlik alınmaz, kişi yalnızca kendi kaydını değiştirebilir.
 */
export const updateProfileCountry = createServerFn({ method: "POST" })
  .validator(updateCountrySchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountCountry(
      viewer.githubId,
      data.country,
      COUNTRY_UPDATE_INTERVAL_SECONDS
    )
    if (!updated) throw new Error("account:rate-limit")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/** GitHub 13 yaş altına hesap açtırmaz; üst sınır yazım hatalarını yakalar. */
const BIRTH_AGE_RANGE = { min: 13, max: 100 } as const

const updateBirthDateSchema = z.object({
  birthDate: z.iso.date().refine((value) => {
    const age = ageOn(value, new Date())
    return age !== null && age >= BIRTH_AGE_RANGE.min && age <= BIRTH_AGE_RANGE.max
  })
})

/**
 * Saves the signed-in, verified person's birth date. The person is read only from the session cookie, so nobody
 * can write to another account.
 */
export const updateBirthDate = createServerFn({ method: "POST" })
  .validator(updateBirthDateSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await updateAccountBirthDate(viewer.githubId, data.birthDate)
    if (!updated) throw new Error("account:not-eligible")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/**
 * Giriş yapmış ve onaylı kişinin şehir, cinsiyet, rüya takımı ve favori takımını kaydeder; yalnızca gönderilen alanlar değişir.
 * Kişi oturum çerezinden okunur. Kendini kadrosuna ekleyemez; listede olmayan oyuncu seçilemez.
 */
export const updateProfileDetails = createServerFn({ method: "POST" })
  .validator(profileDetailsSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    if (data.dreamTeam?.includes(viewer.login.toLowerCase()))
      throw new Error("account:dream-team-self")
    // Kalıcı kart yüzü: GitHub Star kartı yalnızca programdakilere, takım kartı favori takım seçiliyken.
    if (data.cardFace === "github-star" && !isGithubStar(viewer.login))
      throw new Error("account:card-face-not-allowed")
    const team = data.favoriteTeam !== undefined ? data.favoriteTeam : viewer.favoriteTeam
    if (data.cardFace === "team" && !team) throw new Error("account:card-face-not-allowed")
    const result = await updateAccountProfileDetails(viewer.githubId, data)
    if (result === "not-eligible") throw new Error("account:not-eligible")
    if (result === "unknown-player") throw new Error("account:dream-team-unknown-player")
    if (result === "rate-limit") throw new Error("account:rate-limit")
    markListStale()
    // Everything saved here shows on the public profile: the owner sees it on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })

/** Closes the profile setup box for the signed-in owner on every device. */
export const dismissProfileSetup = createServerFn({ method: "POST" }).handler(
  async (): Promise<void> => {
    const viewer = await requireViewer()
    await dismissAccountProfileSetup(viewer.githubId)
  }
)
