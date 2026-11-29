export type SiteConfig = {
  name: string
  shortName: string
  description: string
  url: string
  ogImage: string
  /** X account without the @, used as the `via` of share links. */
  xHandle: string
  links: {
    github: string
    x: string
    buyMeACoffee: string
  }
}
