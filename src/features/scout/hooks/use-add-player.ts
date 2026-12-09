import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { CardRequestSource } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"

import { addPlayerStream } from "@/features/scout/api/add-player.functions"
import { playerKeys } from "@/features/scout/api/query-keys"
import { useBotProtection } from "@/features/scout/hooks/use-bot-protection"
import type { ScoutingStage } from "@/features/scout/types/add-player.types"
import type { ScoredPlayer } from "@/features/scout/types/player.types"

/**
 * Vercel Firewall'daki IP sınırı aşılınca istek sunucu fonksiyonuna hiç ulaşmaz ve 429 döner.
 * Bu gövde TanStack Start'ın serileştirdiği bir yanıt olmadığından istemci onu sabit bir hata
 * koduna çeviremez; arayüzün doğru mesajı gösterebilmesi için 429 burada koda dönüştürülür.
 */
async function fetchWithRateLimit(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const response = await fetch(input, init)
  if (response.status === 429) throw new Error("limit:too-many-requests")
  return response
}

type UseAddPlayerOptions = {
  /** Where the card is asked for, sent with the request's analytics event. */
  source: CardRequestSource
  /** GitHub'dan veri toplanırken biten her aşamada çağrılır; kayıtlı oyuncuda hiç çağrılmaz. */
  onStage?: (stage: ScoutingStage) => void
}

/**
 * Kartı ekler; aşamaları akışla okuyup `onStage`'e iletir, sonunda kaydedilen kartı döner. A card that comes
 * back is counted as `card_requested` with where it was asked for and whether it was new.
 */
export function useAddPlayer({ source, onStage }: UseAddPlayerOptions) {
  const queryClient = useQueryClient()
  useBotProtection()
  return useMutation({
    mutationFn: async (username: string): Promise<ScoredPlayer> => {
      const events = await addPlayerStream({ data: { username }, fetch: fetchWithRateLimit })
      // Stages only arrive while a new card is being scouted; an existing card comes back without any.
      let isNew = false
      for await (const event of events) {
        if (event.type === "done") {
          trackEvent({
            name: "card_requested",
            login: event.player.login,
            from: source,
            new: isNew
          })
          return event.player
        }
        isNew = true
        onStage?.(event)
      }
      throw new Error("stream:incomplete")
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: playerKeys.all })
  })
}
