import "react"

declare module "react" {
  /** Lets CSS variables (like `--card-accent`) be written in inline styles without a type cast. */
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined
  }
}
