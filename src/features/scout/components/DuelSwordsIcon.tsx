import { Sword, Swords } from "lucide-react"
import { cn } from "cn"

/**
 * The crossed swords on a duel button. Inside a `.duel-trigger`, hovering or focusing it swings a blade in
 * from each side to clash in the middle before the crossed swords return, as on the recap's rival screen.
 */
export function DuelSwordsIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-block size-4 shrink-0", className)}>
      <Sword data-side="left" className="duel-sword absolute inset-0 size-full" />
      <Sword data-side="right" className="duel-sword absolute inset-0 size-full" />
      <Swords className="duel-swords absolute inset-0 size-full" />
    </span>
  )
}
