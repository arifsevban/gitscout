import { useSteppedCount } from "@/features/scout/hooks/use-stepped-count"

type CountUpOptions = {
  /** İlk artıştan önceki bekleme; kartların girişi bitsin diye. */
  delay?: number
  /** Her adım arasındaki süre. */
  step?: number
}

/**
 * 0'dan hedefe birer birer sayar (0, 1, 2…). Hareketi azaltma tercihinde sonuç doğrudan görünür.
 * Sayaç bir zamanlayıcıyla senkron tutulur; hedef değişirse bileşen `key` ile yeniden kurulmalı.
 */
export function useCountUp(target: number, { delay = 450, step = 200 }: CountUpOptions = {}) {
  return useSteppedCount(target, { delay, step })
}
