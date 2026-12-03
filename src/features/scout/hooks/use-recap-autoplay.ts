import { useEffect, useState } from "react"

import { useLocation, useNavigate } from "@tanstack/react-router"

/**
 * Whether this recap was opened from "Watch my recap", so its story should start at once. The flag lives in the
 * history entry; it's read once on mount and then removed, so a refresh or going back shows the page as usual.
 */
export function useRecapAutoplay(): boolean {
  const requested = useLocation({ select: (location) => location.state.playRecap === true })
  const [play] = useState(requested)
  const navigate = useNavigate()

  useEffect(() => {
    if (!requested) return
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      state: (previous) => ({ ...previous, playRecap: undefined })
    })
  }, [requested, navigate])

  return play
}
