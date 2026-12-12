import type { Pokemon, PokemonDetails, PokemonPage } from '../types'
import { errorMessage } from '../utils/errors'

// `||`, not `??`: an empty VITE_POKEAPI_BASE in .env must fall back to the default.
export const BASE_URL =
  import.meta.env.VITE_POKEAPI_BASE || 'https://pokeapi.co/api/v2'

export const PAGE_SIZE = 20

/** Minimal shape of GET /pokemon?limit=&offset= */
interface RawListResponse {
  next: string | null
  results: { name: string; url: string }[]
}

/** Minimal shape of GET /pokemon/{id} — only the fields we use. */
interface RawPokemon {
  id: number
  name: string
  sprites: {
    front_default: string | null
    other?: {
      'official-artwork'?: { front_default: string | null }
    }
  }
  types: { slot: number; type: { name: string } }[]
  abilities: { is_hidden: boolean; slot: number; ability: { name: string } }[]
}

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) {
    const text = res.statusText ? ` ${res.statusText}` : ''
    throw new Error(`HTTP ${res.status}${text}`)
  }
  return (await res.json()) as T
}

function normalize(raw: RawPokemon): Pokemon {
  return {
    id: raw.id,
    name: raw.name,
    image:
      raw.sprites.other?.['official-artwork']?.front_default ??
      raw.sprites.front_default ??
      null,
    types: [...raw.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    abilities: [...raw.abilities]
      .sort((a, b) => a.slot - b.slot)
      .map((a) => ({ name: a.ability.name, hidden: a.is_hidden })),
  }
}

export async function fetchPokemonPage(
  offset: number,
  limit: number = PAGE_SIZE,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const list = await getJson<RawListResponse>(
    `${BASE_URL}/pokemon?limit=${limit}&offset=${offset}`,
    signal,
  )
  const details = await fetchPokemonByNames(
    list.results.map((r) => r.name),
    signal,
  )
  return { ...details, hasMore: Boolean(list.next) }
}

/**
 * Loads Pokemon details in parallel with `Promise.allSettled`: one failed
 * request does not discard the others. Throws only if the request was aborted
 * or every request failed (then nothing could be shown anyway).
 */
export async function fetchPokemonByNames(
  names: string[],
  signal?: AbortSignal,
): Promise<PokemonDetails> {
  const results = await Promise.allSettled(
    names.map((name) =>
      getJson<RawPokemon>(`${BASE_URL}/pokemon/${name}`, signal),
    ),
  )
  signal?.throwIfAborted()

  const items: Pokemon[] = []
  const failed: string[] = []
  let firstError: unknown = undefined
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      items.push(normalize(r.value))
    } else {
      failed.push(names[i])
      firstError ??= r.reason
    }
  })

  if (items.length === 0 && failed.length > 0) throw firstError
  return {
    items,
    failed,
    failedMessage: failed.length > 0 ? errorMessage(firstError) : null,
  }
}
