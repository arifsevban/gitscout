import { track } from "@vercel/analytics"

import type { AnalyticsEvent } from "@/schemas/analytics.schema"

import { recordEvent } from "@/lib/site-analytics.functions"

/**
 * Özel olayı hem Vercel Web Analytics'e hem Supabase'e gönderir. Çerez kullanılmaz ve kişisel veri
 * gönderilmez; yalnızca zaten herkese açık olan GitHub kullanıcı adları ve hata kodları gider.
 * Kayıt arka planda gider; başarısız olursa kullanıcının işi etkilenmez, hata konsola yazılır.
 */
export function trackEvent(event: AnalyticsEvent) {
  const { name, ...properties } = event
  track(name, properties)
  recordEvent({ data: event }).catch((error: unknown) => {
    console.error("Could not record analytics event", error)
  })
}

/** The keys of events already sent in this tab's session. */
const SENT_KEY = "gitscout-events-sent"

/**
 * Sends an event at most once per browser session for the same `key`, so opening a story again or saving
 * the same image twice costs no extra writes. Without session storage it still sends, once per page load.
 */
export function trackEventOnce(event: AnalyticsEvent, key: string) {
  if (!firstTimeThisSession(key, sessionStorageOrNull())) return
  trackEvent(event)
}

const sentThisLoad = new Set<string>()

function sessionStorageOrNull(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    // Blocked storage: the in-memory set below still keeps one page load to one event.
    return null
  }
}

/** True the first time `key` is seen in this session (or this page load, without storage). */
export function firstTimeThisSession(key: string, storage: Storage | null): boolean {
  if (sentThisLoad.has(key)) return false
  sentThisLoad.add(key)
  if (!storage) return true
  try {
    const sent = new Set<string>(JSON.parse(storage.getItem(SENT_KEY) ?? "[]") as string[])
    if (sent.has(key)) return false
    sent.add(key)
    storage.setItem(SENT_KEY, JSON.stringify([...sent]))
    return true
  } catch {
    // Unreadable storage: the in-memory set has already let this one through once.
    return true
  }
}
