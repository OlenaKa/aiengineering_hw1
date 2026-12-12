import { BASE_URL, getJson } from './pokeapi'
import { errorMessage } from '../utils/errors'
import { matches, MIN_TYPE_ABILITY_QUERY } from '../utils/search'

interface NamedResource {
  name: string
  url: string
}

interface RawNamedList {
  results: NamedResource[]
}

/** Minimal shape of GET /type/{name} */
interface RawType {
  pokemon: { pokemon: NamedResource }[]
}

/** Minimal shape of GET /ability/{name} */
interface RawAbility {
  pokemon: { pokemon: NamedResource }[]
}

export interface SearchIndex {
  /** Pokedex id by Pokemon name. */
  ids: Map<string, number>
  types: string[]
  abilities: string[]
}

/** `.../pokemon/25/` → 25 */
function idFromUrl(url: string): number {
  const match = /\/(\d+)\/?$/.exec(url)
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER
}

/**
 * Caches a promise by key. A rejected promise is dropped, so the next call
 * makes a new request. Shared requests take no AbortSignal: one search must
 * not cancel a request another search is waiting for.
 */
function cached<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
  let promise = cache.get(key)
  if (!promise) {
    promise = load()
    cache.set(key, promise)
    promise.catch(() => cache.delete(key))
  }
  return promise
}

const indexCache = new Map<string, Promise<SearchIndex>>()
const membersCache = new Map<string, Promise<string[]>>()

export function loadSearchIndex(): Promise<SearchIndex> {
  return cached(indexCache, 'index', async () => {
    const [pokemon, types, abilities] = await Promise.all([
      getJson<RawNamedList>(`${BASE_URL}/pokemon?limit=100000`),
      getJson<RawNamedList>(`${BASE_URL}/type?limit=1000`),
      getJson<RawNamedList>(`${BASE_URL}/ability?limit=1000`),
    ])
    return {
      ids: new Map(pokemon.results.map((r) => [r.name, idFromUrl(r.url)])),
      types: types.results.map((r) => r.name),
      abilities: abilities.results.map((r) => r.name),
    }
  })
}

export function fetchTypeMembers(name: string): Promise<string[]> {
  return cached(membersCache, `type/${name}`, async () => {
    const raw = await getJson<RawType>(`${BASE_URL}/type/${name}`)
    return raw.pokemon.map((p) => p.pokemon.name)
  })
}

export function fetchAbilityMembers(name: string): Promise<string[]> {
  return cached(membersCache, `ability/${name}`, async () => {
    const raw = await getJson<RawAbility>(`${BASE_URL}/ability/${name}`)
    return raw.pokemon.map((p) => p.pokemon.name)
  })
}

export interface SearchResult {
  /** Matching names, sorted by Pokedex id. */
  names: string[]
  /** Types and abilities whose Pokemon could not be loaded, e.g. `ability/solar-power`. */
  failedLookups: string[]
  /** Error of the first failed lookup, e.g. "HTTP 500". */
  failedMessage: string | null
}

/**
 * Pokemon whose name, type or ability contains `query` (already normalized).
 * Type and ability lookups run with `Promise.allSettled`: one failed lookup
 * does not discard the others. Throws only if nothing was found and some
 * lookup failed (then the result would be wrong, not empty).
 */
export async function findPokemonNames(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const index = await loadSearchIndex()
  signal?.throwIfAborted()

  const found = new Set<string>()
  for (const name of index.ids.keys()) {
    if (matches(name, query)) found.add(name)
  }

  const failedLookups: string[] = []
  let firstError: unknown = undefined

  if (query.length >= MIN_TYPE_ABILITY_QUERY) {
    const lookups = [
      ...index.types
        .filter((t) => matches(t, query))
        .map((t) => ({ key: `type/${t}`, load: () => fetchTypeMembers(t) })),
      ...index.abilities
        .filter((a) => matches(a, query))
        .map((a) => ({ key: `ability/${a}`, load: () => fetchAbilityMembers(a) })),
    ]
    const results = await Promise.allSettled(lookups.map((l) => l.load()))
    signal?.throwIfAborted()

    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        for (const name of r.value) {
          if (index.ids.has(name)) found.add(name)
        }
      } else {
        failedLookups.push(lookups[i].key)
        firstError ??= r.reason
      }
    })
  }

  if (found.size === 0 && failedLookups.length > 0) throw firstError

  return {
    names: [...found].sort((a, b) => index.ids.get(a)! - index.ids.get(b)!),
    failedLookups,
    failedMessage: failedLookups.length > 0 ? errorMessage(firstError) : null,
  }
}
