/** Value returned when the IP cannot be read or is not recognised. */
export const UNKNOWN_IP_BUCKET = "unknown"

/** The counted IPv6 prefix: /64, i.e. the first four groups. */
const IPV6_PREFIX_GROUPS = 4

/** Expands an IPv6 address to its full eight-group form; `null` if invalid. */
function expandIpv6(ip: string): string[] | null {
  const halves = ip.split("::")
  if (halves.length > 2) return null
  const [head = "", tail] = halves
  const left = head ? head.split(":") : []
  const right = tail ? tail.split(":") : []
  const missing = 8 - left.length - right.length
  if (tail === undefined ? missing !== 0 : missing < 1) return null
  const groups = [
    ...left,
    ...Array.from({ length: tail === undefined ? 0 : missing }, () => "0"),
    ...right
  ]
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null
  return groups.map((group) => group.padStart(4, "0"))
}

/**
 * The identity the card-creation limit counts. An IPv4 address stays as it is. With IPv6 a connection usually gets
 * a whole /64 block and the address can change freely inside it, so the block is what is counted.
 * An IPv4 embedded in IPv6 (`::ffff:1.2.3.4`) counts as IPv4. An empty or unrecognised value becomes `UNKNOWN_IP_BUCKET`.
 */
export function ipBucket(ip: string | undefined): string {
  const value = (ip ?? "").trim().toLowerCase()
  if (!value) return UNKNOWN_IP_BUCKET
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(value)
  if (mapped?.[1]) return mapped[1]
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) return value
  const groups = expandIpv6(value.split("%")[0] ?? "")
  if (!groups) return UNKNOWN_IP_BUCKET
  return `${groups.slice(0, IPV6_PREFIX_GROUPS).join(":")}::/64`
}
