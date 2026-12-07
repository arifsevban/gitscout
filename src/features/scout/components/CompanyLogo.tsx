import { cn } from "cn"

type CompanyLogoProps = {
  name: string
  logo: string | null
  /** CSS pixels. */
  size: number
  className?: string
}

/**
 * A company's GitHub avatar, or its first letter when its people don't link to one account. Square with soft
 * corners, so it never reads as a person's round avatar.
 */
export function CompanyLogo({ name, logo, size, className }: CompanyLogoProps) {
  const box = cn(
    "shrink-0 overflow-hidden rounded-[22%] bg-muted ring-1 ring-border ring-inset",
    className
  )
  if (logo) {
    // The white tile keeps a black transparent logo visible in dark mode. Its edge would show as a light fringe
    // around a dark logo's antialiased corners, so a hairline drawn over the image covers it.
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-[22%] bg-white after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/10 after:ring-inset dark:after:ring-white/10",
          className
        )}
      >
        <img
          src={`${logo}?size=${size * 2}`}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          className="size-full scale-[1.04] object-cover"
        />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
      className={cn(box, "flex items-center justify-center font-semibold text-muted-foreground")}
    >
      {Array.from(name.trim())[0]?.toLocaleUpperCase("tr") ?? "?"}
    </span>
  )
}
