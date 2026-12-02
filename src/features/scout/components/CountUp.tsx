import { useEffect, useState } from "react"

import { prefersReducedMotion } from "@/features/scout/helpers/prefers-reduced-motion"

const COUNT_MS = 700

/** A number that counts up from zero after a short delay. */
export function CountUp({
  value,
  format,
  delay
}: {
  value: number
  format: (value: number) => string
  delay: number
}) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    let frame = 0
    const reduce = prefersReducedMotion()
    const timer = window.setTimeout(
      () => {
        if (reduce) {
          setShown(value)
          return
        }
        const started = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - started) / COUNT_MS)
          setShown(Math.round(value * (1 - (1 - t) ** 3)))
          if (t < 1) frame = window.requestAnimationFrame(tick)
        }
        frame = window.requestAnimationFrame(tick)
      },
      reduce ? 0 : delay
    )
    return () => {
      window.clearTimeout(timer)
      window.cancelAnimationFrame(frame)
    }
  }, [value, delay])

  return format(shown)
}
