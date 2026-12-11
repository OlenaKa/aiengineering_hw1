export type PokemonTypeName =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy'

export interface Ability {
  name: string
  hidden: boolean
}

export interface Pokemon {
  id: number
  name: string
  image: string | null
  types: string[]
  abilities: Ability[]
}

/** Result of loading several Pokemon in parallel: some may fail. */
export interface PokemonDetails {
  items: Pokemon[]
  /** Names of Pokemon whose detail request failed. */
  failed: string[]
  /** Error of the first failed request, e.g. "HTTP 500". */
  failedMessage: string | null
}

export interface PokemonPage extends PokemonDetails {
  hasMore: boolean
}
