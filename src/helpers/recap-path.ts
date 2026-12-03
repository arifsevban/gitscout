/** The new address of an old `/season` page: the same path ending in `/recap`, with the same query. */
export function recapPath(pathname: string, search: string): string {
  return `${pathname.replace(/\/season\/?$/, "/recap")}${search}`
}
