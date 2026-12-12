import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPokemonByNames, PAGE_SIZE } from '../api/pokeapi'
import { findPokemonNames } from '../api/search'
import type { Pokemon, PokemonDetails } from '../types'
import { errorMessage, isAbortError } from '../utils/errors'
import { mergeUnique } from '../utils/mergeUnique'

export type SearchStatus = 'loading' | 'success' | 'error'

/**
 * Searches the whole Pokedex for `query` (already normalized) and loads the
 * matches 20 at a time. The component using it is keyed by the query, so a
 * new query starts from a fresh state.
 */
export function usePokemonSearch(query: string) {
  const [status, setStatus] = useState<SearchStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [matches, setMatches] = useState<string[]>([])
  const [pokemon, setPokemon] = useState<Pokemon[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [failedNames, setFailedNames] = useState<string[]>([])
  const [failedError, setFailedError] = useState<string | null>(null)
  // Types and abilities whose Pokemon could not be loaded
  const [failedLookups, setFailedLookups] = useState<string[]>([])
  const [failedLookupsError, setFailedLookupsError] = useState<string | null>(null)

  const matchesRef = useRef<string[]>([])
  const nextOffsetRef = useRef(0)
  const failedOffsetRef = useRef<number | null>(null)
  const failedNamesRef = useRef<string[]>([])
  const searchDoneRef = useRef(false)
  const loadingMoreRef = useRef(false)
  const searchCtrlRef = useRef<AbortController | null>(null)
  const moreCtrlRef = useRef<AbortController | null>(null)

  const applyDetails = useCallback(
    (details: PokemonDetails, retried: string[] = []) => {
      setPokemon((prev) => mergeUnique(prev, details.items))
      const names = [
        ...failedNamesRef.current.filter((n) => !retried.includes(n)),
        ...details.failed,
      ]
      failedNamesRef.current = names
      setFailedNames(names)
      setFailedError(names.length > 0 ? details.failedMessage : null)
    },
    [],
  )

  const loadPage = useCallback(
    async (offset: number, signal: AbortSignal) => {
      const names = matchesRef.current.slice(offset, offset + PAGE_SIZE)
      if (names.length > 0) {
        applyDetails(await fetchPokemonByNames(names, signal))
      }
      nextOffsetRef.current = offset + PAGE_SIZE
      setHasMore(nextOffsetRef.current < matchesRef.current.length)
    },
    [applyDetails],
  )

  // Finds the names and loads the first page. Sets state only after `await`.
  const runSearch = useCallback(async () => {
    searchCtrlRef.current?.abort()
    const ctrl = new AbortController()
    searchCtrlRef.current = ctrl

    try {
      const result = await findPokemonNames(query, ctrl.signal)
      matchesRef.current = result.names
      failedNamesRef.current = []
      await loadPage(0, ctrl.signal)
      setMatches(result.names)
      setFailedLookups(result.failedLookups)
      setFailedLookupsError(result.failedMessage)
      failedOffsetRef.current = null
      searchDoneRef.current = true
      setStatus('success')
    } catch (e: unknown) {
      if (isAbortError(e) || ctrl.signal.aborted) return
      failedOffsetRef.current = 0
      searchDoneRef.current = true
      setError(errorMessage(e))
      setStatus('error')
    }
  }, [query, loadPage])

  /** One "load more"-type request at a time (double clicks, retries). */
  const runLocked = useCallback(
    async (
      task: (signal: AbortSignal) => Promise<void>,
      onError: (e: unknown) => void,
    ) => {
      if (loadingMoreRef.current) return
      loadingMoreRef.current = true

      const ctrl = new AbortController()
      moreCtrlRef.current = ctrl
      setIsLoadingMore(true)
      try {
        await task(ctrl.signal)
      } catch (e: unknown) {
        if (!(isAbortError(e) || ctrl.signal.aborted)) onError(e)
      } finally {
        if (moreCtrlRef.current === ctrl || moreCtrlRef.current === null) {
          moreCtrlRef.current = null
          loadingMoreRef.current = false
          setIsLoadingMore(false)
        }
      }
    },
    [],
  )

  const fetchMore = useCallback(
    (offset: number) =>
      runLocked(
        async (signal) => {
          setLoadMoreError(null)
          await loadPage(offset, signal)
          failedOffsetRef.current = null
        },
        (e) => {
          failedOffsetRef.current = offset
          setLoadMoreError(errorMessage(e))
        },
      ),
    [loadPage, runLocked],
  )

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || !hasMore) return
    void fetchMore(nextOffsetRef.current)
  }, [fetchMore, hasMore])

  /** Retries the search itself or the page that failed. */
  const retry = useCallback(() => {
    const offset = failedOffsetRef.current
    if (offset === null) return
    if (offset === 0) {
      setStatus('loading')
      setError(null)
      void runSearch()
    } else {
      void fetchMore(offset)
    }
  }, [fetchMore, runSearch])

  /**
   * Runs the search again from scratch. Loaded type and ability lists are
   * cached, so only the failed lookups make new requests.
   */
  const retryLookups = useCallback(() => {
    moreCtrlRef.current?.abort()
    moreCtrlRef.current = null
    loadingMoreRef.current = false
    setIsLoadingMore(false)
    setLoadMoreError(null)
    setPokemon([])
    setFailedNames([])
    setFailedError(null)
    setFailedLookups([])
    setFailedLookupsError(null)
    setStatus('loading')
    void runSearch()
  }, [runSearch])

  /** Retries only the Pokemon that failed inside loaded pages. */
  const retryFailed = useCallback(() => {
    const names = failedNamesRef.current
    if (names.length === 0) return
    void runLocked(
      async (signal) => {
        applyDetails(await fetchPokemonByNames(names, signal), names)
      },
      (e) => setFailedError(errorMessage(e)),
    )
  }, [applyDetails, runLocked])

  useEffect(() => {
    // Effect re-runs with kept state (Fast Refresh) must not restart the search.
    if (!searchDoneRef.current) {
      // runSearch sets state only after `await`, never synchronously.
      // oxlint-disable-next-line react/set-state-in-effect
      void runSearch()
    }
    return () => {
      searchCtrlRef.current?.abort()
      moreCtrlRef.current?.abort()
      moreCtrlRef.current = null
      loadingMoreRef.current = false
    }
  }, [runSearch])

  return {
    status,
    error,
    matches,
    pokemon,
    hasMore,
    isLoadingMore,
    loadMoreError,
    failedNames,
    failedError,
    failedLookups,
    failedLookupsError,
    loadMore,
    retry,
    retryFailed,
    retryLookups,
  }
}
