import type { Pokemon } from '../types'

/** Merge without duplicates by id, keeping Pokedex order. */
export function mergeUnique(prev: Pokemon[], next: Pokemon[]): Pokemon[] {
  const seen = new Set(prev.map((p) => p.id))
  return [...prev, ...next.filter((p) => !seen.has(p.id))].sort(
    (a, b) => a.id - b.id,
  )
}
