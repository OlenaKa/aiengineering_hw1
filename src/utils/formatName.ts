/** `mr-mime` → `Mr mime` */
export function formatName(name: string): string {
  const spaced = name.replace(/-/g, ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

/** `generation-iv` → `Generation IV` */
export function formatGeneration(name: string): string {
  const match = /^generation-([a-z]+)$/.exec(name)
  return match ? `Generation ${match[1].toUpperCase()}` : formatName(name)
}

const STAT_NAMES: Record<string, string> = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Attack',
  'special-defense': 'Sp. Defense',
  speed: 'Speed',
}

/** `special-attack` → `Sp. Attack` */
export function formatStat(name: string): string {
  return STAT_NAMES[name] ?? formatName(name)
}

/** `6.9` → `6,9`, `12.5` → `12,5`, `50` → `50` (Ukrainian decimal comma). */
export function formatNumber(n: number): string {
  return n.toLocaleString('uk-UA', { maximumFractionDigits: 1 })
}
