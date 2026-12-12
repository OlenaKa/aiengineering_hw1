import type { PastTypes, PokemonFullDetails, SpeciesInfo, Sprite, Stat } from '../types'
import { errorMessage } from '../utils/errors'
import { BASE_URL, getJson } from './pokeapi'

interface NamedResource {
  name: string
  url: string
}

type SpriteUrl = string | null | undefined

/** Shape of GET /pokemon/{id}: the fields the details window shows. */
interface RawPokemonFull {
  id: number
  name: string
  height?: number | null
  weight?: number | null
  base_experience?: number | null
  order?: number | null
  is_default?: boolean | null
  species: NamedResource
  sprites: {
    front_default?: SpriteUrl
    back_default?: SpriteUrl
    front_shiny?: SpriteUrl
    back_shiny?: SpriteUrl
    front_female?: SpriteUrl
    back_female?: SpriteUrl
    front_shiny_female?: SpriteUrl
    back_shiny_female?: SpriteUrl
    other?: {
      'official-artwork'?: { front_default?: SpriteUrl; front_shiny?: SpriteUrl }
    }
  }
  types: { slot: number; type: NamedResource }[]
  past_types?: { generation: NamedResource; types: { slot: number; type: NamedResource }[] }[]
  abilities: { is_hidden: boolean; slot: number; ability: NamedResource | null }[]
  stats: { base_stat: number; effort: number; stat: NamedResource }[]
  held_items?: { item: NamedResource }[]
  forms?: NamedResource[]
  moves?: { move: NamedResource }[]
}

interface RawSpecies {
  name: string
  genera?: { genus: string; language: NamedResource }[]
  flavor_text_entries?: { flavor_text: string; language: NamedResource }[]
  habitat?: NamedResource | null
  color?: NamedResource | null
  shape?: NamedResource | null
  generation?: NamedResource | null
  growth_rate?: NamedResource | null
  egg_groups?: NamedResource[]
  capture_rate?: number | null
  base_happiness?: number | null
  hatch_counter?: number | null
  gender_rate?: number | null
  is_baby?: boolean
  is_legendary?: boolean
  is_mythical?: boolean
  varieties?: { pokemon: NamedResource }[]
  evolves_from_species?: NamedResource | null
  evolution_chain?: { url: string } | null
}

interface RawChainLink {
  species: NamedResource
  evolves_to: RawChainLink[]
}

interface RawEvolutionChain {
  chain: RawChainLink
}

/** Keeps a value only if it is a real one: drops `null`, `undefined`, NaN and blank strings. */
function present<T>(value: T | null | undefined): T | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value === 'number' && Number.isNaN(value)) return undefined
  if (typeof value === 'string' && value.trim() === '') return undefined
  return value
}

function names(list: (NamedResource | null | undefined)[] | undefined): string[] {
  return (list ?? []).map((r) => present(r?.name)).filter((n): n is string => Boolean(n))
}

/**
 * API links point at pokeapi.co. Rebuild them on BASE_URL, so an overridden
 * VITE_POKEAPI_BASE is used for every request.
 */
function onBase(url: string): string {
  const marker = '/api/v2'
  const i = url.indexOf(marker)
  return i === -1 ? url : `${BASE_URL}${url.slice(i + marker.length)}`
}

const SPRITE_LABELS: [keyof RawPokemonFull['sprites'], string][] = [
  ['front_default', 'Спереду'],
  ['back_default', 'Ззаду'],
  ['front_shiny', 'Shiny спереду'],
  ['back_shiny', 'Shiny ззаду'],
  ['front_female', 'Самка спереду'],
  ['back_female', 'Самка ззаду'],
  ['front_shiny_female', 'Shiny самка спереду'],
  ['back_shiny_female', 'Shiny самка ззаду'],
]

function normalizeSprites(raw: RawPokemonFull['sprites']): Sprite[] {
  const sprites: Sprite[] = []
  const art = raw.other?.['official-artwork']
  const add = (label: string, url: SpriteUrl, pixelArt: boolean) => {
    const u = present(url)
    if (u) sprites.push({ label, url: u, pixelArt })
  }
  add('Офіційний арт', art?.front_default, false)
  add('Офіційний арт shiny', art?.front_shiny, false)
  for (const [key, label] of SPRITE_LABELS) {
    const value = raw[key]
    if (typeof value === 'string') add(label, value, true)
  }
  return sprites
}

function normalizePokemon(raw: RawPokemonFull): PokemonFullDetails {
  const height = present(raw.height)
  const weight = present(raw.weight)
  const pastTypes: PastTypes[] = (raw.past_types ?? [])
    .map((p) => ({
      generation: p.generation?.name ?? '',
      types: names([...p.types].sort((a, b) => a.slot - b.slot).map((t) => t.type)),
    }))
    .filter((p) => p.generation && p.types.length > 0)
  const stats: Stat[] = raw.stats
    .filter((s) => present(s.stat?.name) && Number.isFinite(s.base_stat))
    .map((s) => ({ name: s.stat.name, base: s.base_stat, effort: s.effort ?? 0 }))

  return {
    id: raw.id,
    name: raw.name,
    height: height === undefined ? undefined : height / 10,
    weight: weight === undefined ? undefined : weight / 10,
    baseExperience: present(raw.base_experience),
    order: present(raw.order) !== undefined && raw.order! > 0 ? raw.order! : undefined,
    isDefault: raw.is_default ?? true,
    artwork:
      present(raw.sprites.other?.['official-artwork']?.front_default) ??
      present(raw.sprites.front_default),
    types: names([...raw.types].sort((a, b) => a.slot - b.slot).map((t) => t.type)),
    pastTypes,
    abilities: [...raw.abilities]
      .sort((a, b) => a.slot - b.slot)
      .filter((a) => present(a.ability?.name))
      .map((a) => ({ name: a.ability!.name, hidden: a.is_hidden })),
    stats,
    heldItems: names(raw.held_items?.map((h) => h.item)),
    forms: names(raw.forms),
    moves: names(raw.moves?.map((m) => m.move)).sort(),
    sprites: normalizeSprites(raw.sprites),
  }
}

/** Flavor text comes with hard line breaks and form feeds from the games. */
function cleanText(text: string): string {
  return (
    text
      // A soft hyphen before a line break splits a word: "evolu\u00AD\ntion".
      .replace(/\u00AD\s*/g, '')
      .replace(/[\n\f\r]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
}

function branches(link: RawChainLink): string[][] {
  if (link.evolves_to.length === 0) return [[link.species.name]]
  return link.evolves_to.flatMap((next) =>
    branches(next).map((path) => [link.species.name, ...path]),
  )
}

async function fetchSpecies(url: string, signal?: AbortSignal): Promise<SpeciesInfo> {
  const raw = await getJson<RawSpecies>(onBase(url), signal)
  const evolutionBranches = raw.evolution_chain?.url
    ? branches((await getJson<RawEvolutionChain>(onBase(raw.evolution_chain.url), signal)).chain)
    : []

  const en = (l: { language: NamedResource }) => l.language.name === 'en'
  const flavor = raw.flavor_text_entries?.filter(en).at(-1)?.flavor_text
  const genderRate = present(raw.gender_rate)

  return {
    name: raw.name,
    genus: present(raw.genera?.find(en)?.genus),
    flavorText: present(flavor ? cleanText(flavor) : undefined),
    habitat: present(raw.habitat?.name),
    color: present(raw.color?.name),
    shape: present(raw.shape?.name),
    generation: present(raw.generation?.name),
    growthRate: present(raw.growth_rate?.name),
    eggGroups: names(raw.egg_groups),
    captureRate: present(raw.capture_rate),
    baseHappiness: present(raw.base_happiness),
    hatchCounter: present(raw.hatch_counter),
    genderless: genderRate === -1,
    femalePercent:
      genderRate !== undefined && genderRate >= 0 ? (genderRate / 8) * 100 : undefined,
    isBaby: raw.is_baby ?? false,
    isLegendary: raw.is_legendary ?? false,
    isMythical: raw.is_mythical ?? false,
    varieties: names(raw.varieties?.map((v) => v.pokemon)),
    evolvesFrom: present(raw.evolves_from_species?.name),
    // A single stage is not an evolution: show the section only for real chains.
    evolutionBranches: evolutionBranches.filter((b) => b.length > 1),
  }
}

const detailsCache = new Map<number, Promise<PokemonFullDetails>>()

/**
 * Loads /pokemon/{id}, then its species and evolution chain. If only the
 * species part fails, the result still has the main data and `speciesError`.
 * Results are cached; one with `speciesError` is dropped from the cache, so
 * opening the window again (or "retry") asks the API again.
 */
export function fetchPokemonDetails(id: number): Promise<PokemonFullDetails> {
  let promise = detailsCache.get(id)
  if (promise) return promise

  promise = (async () => {
    const raw = await getJson<RawPokemonFull>(`${BASE_URL}/pokemon/${id}`)
    const details = normalizePokemon(raw)
    try {
      details.species = await fetchSpecies(raw.species.url)
    } catch (e: unknown) {
      details.speciesError = errorMessage(e)
    }
    return details
  })()

  detailsCache.set(id, promise)
  promise.then(
    (d) => {
      if (d.speciesError) detailsCache.delete(id)
    },
    () => detailsCache.delete(id),
  )
  return promise
}
