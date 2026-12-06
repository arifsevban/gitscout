/** A company as one league: the address part and the name shown. */
export type CompanyName = { slug: string; label: string }

/** Not an employer: schools, working alone and filler answers never form a league. */
const NOT_A_COMPANY =
  /universit|üniversite|college|school|student|öğrenci|freelanc|self[\s-]?employ|^self$|^myself$|consultant|working for|^none$|^n\/?a$|^-+$|\bnda\b|^yes\b|^home$|personal|open source/i

/** The first `@org` mentioned: GitHub turns these into links, so it is the most deliberate answer. */
const HANDLE = /(?:^|[\s(])@([a-z0-9][\w.-]*)/i

/** Several employers or a role after the name: only the first part counts. */
const SEPARATOR = /\s*(?:[,|·/;&]|\s-\s|\s\.\s)\s*/

const TRAILING_WORDS =
  /\s+(?:group|tech|technology|technologies|inc|corp|corporation|llc|ltd|limited|gmbh|co|company|a\.?\s?ş|as)\.?$/i

const DOMAIN_END = /\.(?:com\.tr|com|io|net|org|dev|co|ai|app)$/i

const TURKISH: Record<string, string> = {
  ı: "i",
  İ: "i",
  ş: "s",
  Ş: "s",
  ğ: "g",
  Ğ: "g",
  ü: "u",
  Ü: "u",
  ö: "o",
  Ö: "o",
  ç: "c",
  Ç: "c"
}

const fromUrl = (text: string): string | null => {
  try {
    const url = new URL(text)
    // A page on a site (github.com/someone) names the site, not the employer.
    if (url.pathname.replace(/\/+$/, "") !== "") return null
    return url.hostname.replace(/^www\./, "")
  } catch {
    // Not a URL after all: nothing usable in it.
    return null
  }
}

/** Removes words and endings that don't tell companies apart, keeping the original casing. */
function clean(text: string): string {
  let name = text
    .replace(/\(.*?\)/g, " ")
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
  name = name.replace(DOMAIN_END, "")
  let previous = ""
  while (previous !== name) {
    previous = name
    name = name.replace(TRAILING_WORDS, "").replace(/[\s.-]+$/, "")
  }
  return name
}

/**
 * The company a GitHub profile's "company" field names, or null when it names none. Different spellings of one
 * employer (`@trendyol`, `Trendyol Group`, `Trendyol Tech`, `trendyol.com`) share a slug.
 */
export function companyName(raw: string | null | undefined): CompanyName | null {
  const text = raw?.trim() ?? ""
  if (text === "" || NOT_A_COMPANY.test(text)) return null
  const handle = HANDLE.exec(text)?.[1]
  // A link is read whole, before its slashes could pass for separators.
  const candidate = /^https?:\/\//i.test(text)
    ? fromUrl(text.split(/\s/)[0] ?? "")
    : (handle ?? text.split(SEPARATOR)[0] ?? "")
  if (!candidate) return null
  const label = clean(candidate)
  const slug = label
    .replace(/[ıİşŞğĞüÜöÖçÇ]/g, (letter) => TURKISH[letter] ?? letter)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (slug.length < 2 || slug.length > 40 || label.length > 40) return null
  return { slug, label }
}

/**
 * The name to show for a company: the spelling most people use, counting `trendyol` and `Trendyol` as one and
 * showing a capitalised form of it; an all-lowercase handle gets a capital first letter.
 */
export function pickCompanyLabel(labels: readonly string[]): string {
  const counts = new Map<string, number>()
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1)
  const groups = new Map<string, number>()
  for (const [label, count] of counts) {
    groups.set(label.toLowerCase(), (groups.get(label.toLowerCase()) ?? 0) + count)
  }
  const [group] = [...groups].sort(
    ([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b)
  )[0] ?? [""]
  const capitalised = [...counts]
    .filter(([label]) => label.toLowerCase() === group && label !== label.toLowerCase())
    .sort(([, a], [, b]) => b - a)[0]?.[0]
  return capitalised ?? group.charAt(0).toLocaleUpperCase("en") + group.slice(1)
}
