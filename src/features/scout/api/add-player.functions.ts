import { createServerFn } from "@tanstack/react-start"
import { getRequestIP } from "@tanstack/react-start/server"

import { requestIsBot } from "@/lib/bot-id"
import { purgePlayerPages } from "@/lib/cdn-cache"
import { ipBucket, UNKNOWN_IP_BUCKET } from "@/helpers/ip-bucket"

import { fetchPlayerFacts } from "@/features/scout/api/fetch-player-facts.api"
import { GithubError } from "@/features/scout/api/get-github-data.api"
import { cachedList, markListStale } from "@/features/scout/api/list-cache"
import { createLookupGuard } from "@/features/scout/api/lookup-guard"
import type { LookupFailure } from "@/features/scout/api/lookup-guard"
import { countRecentPlayers } from "@/features/scout/api/player-activity-store"
import { getScoredPlayer } from "@/features/scout/api/player-store"
import { insertPlayer, takeLookup } from "@/features/scout/api/player-write-store"
import { cachedProfile } from "@/features/scout/api/profile-cache"
import {
  NEW_LOOKUPS_PER_IP,
  NEW_PLAYERS_PER_HOUR,
  NOT_FOUND_TTL_MS
} from "@/features/scout/constants/scoring.constants"
import { addPlayerSchema } from "@/features/scout/schemas/player.schema"
import type { AddPlayerEvent, ScoutingStage } from "@/features/scout/types/add-player.types"
import type { ScoredPlayer } from "@/features/scout/types/player.types"
import { usesSampleData } from "@/env.server"

const HOUR_MS = 60 * 60_000

/**
 * GitHub hataları istemciye sabit bir kodla gider (`github:not-found`); mesaj arayüzde dile göre yazılır.
 * Sunucu tarafındaki ayrıntı `cause` içinde ve logda kalır.
 */
async function fetchFacts(login: string, onStage?: (stage: ScoutingStage) => void) {
  try {
    return await fetchPlayerFacts(login, new Date(), onStage)
  } catch (error) {
    if (error instanceof GithubError) throw new Error(`github:${error.kind}`, { cause: error })
    throw error
  }
}

/**
 * Sınır dolduğunda ya da token yokken GitHub'a gidilmez, kota harcanmaz. Diğer hatalarda sorgu GitHub'a
 * ulaşmıştır; bulunamayan ad ayrıca hatırlanır.
 */
function classifyLookupFailure(error: unknown): LookupFailure {
  if (!(error instanceof Error)) return "costly"
  // Saatlik sınırın ve IP sınırının kendi hataları: nedeni yok, GitHub'a gidilmedi.
  if (error.message === "github:rate-limit" && error.cause === undefined) return "free"
  if (error.message === "limit:ip-lookups" || error.message === "bot:blocked") return "free"
  const { cause } = error
  if (!(cause instanceof GithubError)) return "costly"
  if (cause.kind === "not-found") return "not-found"
  if (cause.kind === "rate-limit" || cause.kind === "missing-token") return "free"
  return "costly"
}

const lookups = createLookupGuard({
  windowMs: HOUR_MS,
  notFoundTtlMs: NOT_FOUND_TTL_MS,
  classify: classifyLookupFailure
})

/**
 * İsteği yapanın IP kovası. Vercel X-Forwarded-For başlığını kendisi yazar; istemcinin gönderdiği değer
 * kullanılmaz. Akışlı yanıtta istek bağlamı sonradan kaybolabileceği için işleyicinin başında okunur.
 */
function requestIpBucket(): string {
  return ipBucket(getRequestIP({ xForwardedFor: true }))
}

/**
 * A listed player comes from the cached profile, as on the profile page; the database is asked only for names
 * the list doesn't have yet, which may have been added in the last few minutes.
 */
async function findPlayer(username: string): Promise<ScoredPlayer | null> {
  const list = await cachedList()
  const key = username.toLowerCase()
  if (list.players.some((player) => player.login.toLowerCase() === key)) {
    const profile = await cachedProfile(username, list)
    if (profile) return profile.player
  }
  return await getScoredPlayer(username)
}

/**
 * Oyuncu kayıtlıysa GitHub'a gitmeden döner. Değilse bir kez çekilip kaydedilir;
 * kayıtlı veri sonradan değiştirilemez. Saatlik sınıra başarısız sorgular da sayılır: yoksa var olmayan
 * adlarla GitHub kotası sınırsızca harcanabilir ve yeni kartlar da yenileme de durur.
 */
async function createPlayer(
  username: string,
  lookupBucket: string,
  isBot: Promise<boolean>,
  onStage?: (stage: ScoutingStage) => void
): Promise<ScoredPlayer> {
  const existing = await findPlayer(username)
  if (existing) return existing
  if (usesSampleData) throw new Error("sample:read-only")

  // Aynı ad için süren sorguya katılan istek aşama bildirimi almaz; yalnızca sonucu bekler.
  return lookups.run(username.toLowerCase(), async () => {
    // Opening a card that exists never needs the browser check; only a new GitHub lookup does, so a blocked
    // check script at worst stops someone adding a card, not reading one.
    if (await isBot) throw new Error("bot:blocked")
    if ((await countRecentPlayers()) + lookups.recentFailures() >= NEW_PLAYERS_PER_HOUR) {
      throw new Error("github:rate-limit")
    }
    // Hak yalnızca GitHub'a gerçekten gidilecekken harcanır: kayıtlı kart, süren sorgu ve az önce
    // bulunamayan ad buraya hiç ulaşmaz.
    // IP okunamazsa herkes aynı kovaya düşer ve site toptan kilitlenirdi; o durumda yalnızca ortak sınır geçerli.
    if (lookupBucket === UNKNOWN_IP_BUCKET) {
      console.warn("[limit] istek IP'si okunamadı; kişi başı sınır atlandı")
    } else if (!(await takeLookup(lookupBucket, NEW_LOOKUPS_PER_IP))) {
      throw new Error("limit:ip-lookups")
    }

    const facts = await fetchFacts(username, onStage)
    const player = await insertPlayer({
      login: facts.login,
      fetchedAt: new Date().toISOString(),
      facts
    })
    markListStale()
    // A visit before the card existed may have left a cached "not found" page under this name.
    await purgePlayerPages([player.login], "delete")
    return player
  })
}

export const addPlayer = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(
    async ({ data }): Promise<ScoredPlayer> =>
      await createPlayer(data.username, requestIpBucket(), requestIsBot())
  )

/**
 * `addPlayer` ile aynı işi yapar; GitHub'dan veri toplanırken biten her aşamayı akışla bildirir.
 * Kayıtlı oyuncuda aşama gelmez, doğrudan `done` döner. Hata, akış okunurken fırlatılır.
 */
export const addPlayerStream = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(async function* ({ data }): AsyncGenerator<AddPlayerEvent> {
    // Aşamalar geri çağrıyla gelir; kuyruk onları sırayla akışa aktarır.
    const queue: AddPlayerEvent[] = []
    // Geri çağrılar bu nesneyi değiştirir; ayrı değişkenler döngüde hep ilk değeriyle görünürdü.
    const signal: { finished: boolean; wake?: () => void } = { finished: false }
    const push = (event: AddPlayerEvent) => {
      queue.push(event)
      signal.wake?.()
    }

    const task = createPlayer(data.username, requestIpBucket(), requestIsBot(), (stage) =>
      push({ type: "stage", ...stage })
    )
      .then((player) => push({ type: "done", player }))
      .finally(() => {
        signal.finished = true
        signal.wake?.()
      })

    for (;;) {
      const next = queue.shift()
      if (next) {
        yield next
        continue
      }
      if (signal.finished) break
      await new Promise<void>((resolve) => {
        signal.wake = resolve
      })
      signal.wake = undefined
    }
    // Hata varsa burada yeniden fırlar ve istemcide akışı okuyan döngüye ulaşır.
    await task
  })
