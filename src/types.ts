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

export interface Stat {
  name: string
  base: number
  effort: number
}

export interface Sprite {
  label: string
  url: string
  /** Small game sprite: scaled up without blur. */
  pixelArt: boolean
}

export interface PastTypes {
  generation: string
  types: string[]
}

/** Data from /pokemon-species and its evolution chain. */
export interface SpeciesInfo {
  /** Species name, e.g. `deoxys` for the form `deoxys-attack`. */
  name: string
  genus?: string
  flavorText?: string
  habitat?: string
  color?: string
  shape?: string
  generation?: string
  growthRate?: string
  eggGroups: string[]
  captureRate?: number
  baseHappiness?: number
  hatchCounter?: number
  /** Female share in percent, or `undefined` for genderless Pokemon. */
  femalePercent?: number
  genderless: boolean
  isBaby: boolean
  isLegendary: boolean
  isMythical: boolean
  varieties: string[]
  evolvesFrom?: string
  /** Every path from the first stage to a last one, e.g. eevee → vaporeon. */
  evolutionBranches: string[][]
}

/**
 * Everything the details window shows. Optional fields are either set or
 * absent: never `null`, so the window has nothing empty to print.
 */
export interface PokemonFullDetails {
  id: number
  name: string
  /** Metres. */
  height?: number
  /** Kilograms. */
  weight?: number
  baseExperience?: number
  order?: number
  isDefault: boolean
  artwork?: string
  types: string[]
  pastTypes: PastTypes[]
  abilities: Ability[]
  stats: Stat[]
  heldItems: string[]
  forms: string[]
  moves: string[]
  sprites: Sprite[]
  species?: SpeciesInfo
  /** Why species data could not be loaded, e.g. "HTTP 500". */
  speciesError?: string
}
