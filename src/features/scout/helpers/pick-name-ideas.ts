/**
 * A few names from a comma-separated list, in random order and never twice, so the placeholder of a new
 * league reads differently each time it opens. `random` is there for tests.
 */
export function pickNameIdeas(
  list: string,
  count: number,
  random: () => number = Math.random
): string[] {
  const names = list
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
  for (let index = names.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const current = names[index]
    const swapped = names[other]
    if (current === undefined || swapped === undefined) continue
    names[index] = swapped
    names[other] = current
  }
  return names.slice(0, count)
}
