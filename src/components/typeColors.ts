import type { PokemonTypeName } from '../types'

// Full class names so Tailwind can find them at build time.
export const typeColors: Record<PokemonTypeName, string> = {
  normal: 'bg-stone-400 text-white',
  fire: 'bg-orange-500 text-white',
  water: 'bg-blue-500 text-white',
  electric: 'bg-yellow-400 text-gray-900',
  grass: 'bg-green-500 text-white',
  ice: 'bg-cyan-300 text-gray-900',
  fighting: 'bg-red-700 text-white',
  poison: 'bg-purple-500 text-white',
  ground: 'bg-amber-600 text-white',
  flying: 'bg-indigo-300 text-gray-900',
  psychic: 'bg-pink-500 text-white',
  bug: 'bg-lime-500 text-gray-900',
  rock: 'bg-yellow-700 text-white',
  ghost: 'bg-violet-700 text-white',
  dragon: 'bg-indigo-600 text-white',
  dark: 'bg-neutral-700 text-white',
  steel: 'bg-slate-400 text-white',
  fairy: 'bg-pink-300 text-gray-900',
}

const DEFAULT_TYPE_COLOR = 'bg-gray-400 text-white'

export function getTypeColor(type: string): string {
  return type in typeColors
    ? typeColors[type as PokemonTypeName]
    : DEFAULT_TYPE_COLOR
}
