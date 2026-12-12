/** Types and abilities are searched only from this many characters. */
export const MIN_TYPE_ABILITY_QUERY = 3

/** `Solar Power`, `solar-power` and `solarpower` all become `solarpower`. */
export function normalizeQuery(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

/** `query` must already be normalized. */
export function matches(text: string, query: string): boolean {
  return normalizeQuery(text).includes(query)
}
