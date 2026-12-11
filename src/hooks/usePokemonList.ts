import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPokemonByNames, fetchPokemonPage, PAGE_SIZE } from '../api/pokeapi'
import type { Pokemon, PokemonDetails } from '../types'
import { errorMessage, isAbortError } from '../utils/errors'

export type InitialStatus = 'loading' | 'success' | 'error'

/** Merge without duplicates by id, keeping Pokedex order. */
function mergeUnique(prev: Pokemon[], next: Pokemon[]): Pokemon[] {
  const seen = new Set(prev.map((p) => p.id))
  return [...prev, ...next.filter((p) => !seen.has(p.id))].sort(
    (a, b) => a.id - b.id,
  )
}

export function usePokemonList() {
  // First page
  const [status, setStatus] = useState<InitialStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  // Following pages ("Ще") and re-fetching single failed Pokemon
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  // Pokemon whose detail request failed inside an otherwise loaded page
  const [failedNames, setFailedNames] = useState<string[]>([])
  const [failedError, setFailedError] = useState<string | null>(null)
  // Shared
  const [pokemon, setPokemon] = useState<Pokemon[]>([])
  const [hasMore, setHasMore] = useState(false)

  const nextOffsetRef = useRef(0)
  const failedOffsetRef = useRef<number | null>(null)
  const failedNamesRef = useRef<string[]>([])
  const initialDoneRef = useRef(false)
  const loadingMoreRef = useRef(false)
  const initialCtrlRef = useRef<AbortController | null>(null)
  const moreCtrlRef = useRef<AbortController | null>(null)

  /** Adds loaded Pokemon and records the ones that failed. */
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

  // Fetches the first page. Sets state only after the request settles, so it
  // can run straight from the mount effect (status already starts as 'loading').
  const fetchInitial = useCallback(async () => {
    initialCtrlRef.current?.abort()
    const ctrl = new AbortController()
    initialCtrlRef.current = ctrl

    try {
      const page = await fetchPokemonPage(0, PAGE_SIZE, ctrl.signal)
      failedNamesRef.current = []
      applyDetails(page)
      setHasMore(page.hasMore)
      nextOffsetRef.current = PAGE_SIZE
      failedOffsetRef.current = null
      initialDoneRef.current = true
      setStatus('success')
    } catch (e: unknown) {
      if (isAbortError(e) || ctrl.signal.aborted) return
      failedOffsetRef.current = 0
      initialDoneRef.current = true
      setError(errorMessage(e))
      setStatus('error')
    }
  }, [applyDetails])

  /**
   * Runs one "load more"-type request under a shared lock, so double clicks
   * and overlapping retries cannot start a second request.
   */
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
        // Release unless a newer request already holds the lock. Effect
        // cleanup sets the ref to null, so an aborted request still resets
        // the loading state instead of leaving the button disabled.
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
          const page = await fetchPokemonPage(offset, PAGE_SIZE, signal)
          applyDetails(page)
          setHasMore(page.hasMore)
          nextOffsetRef.current = offset + PAGE_SIZE
          failedOffsetRef.current = null
        },
        (e) => {
          failedOffsetRef.current = offset
          setLoadMoreError(errorMessage(e))
        },
      ),
    [applyDetails, runLocked],
  )

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || !hasMore) return
    void fetchMore(nextOffsetRef.current)
  }, [fetchMore, hasMore])

  /** Retries the whole page request that failed (first page or a "Ще" page). */
  const retry = useCallback(() => {
    const offset = failedOffsetRef.current
    if (offset === null) return
    if (offset === 0) {
      setStatus('loading')
      setError(null)
      void fetchInitial()
    } else {
      void fetchMore(offset)
    }
  }, [fetchMore, fetchInitial])

  /** Retries only the Pokemon that failed inside loaded pages. */
  const retryFailed = useCallback(() => {
    const names = failedNamesRef.current
    if (names.length === 0) return
    void runLocked(
      async (signal) => {
        const details = await fetchPokemonByNames(names, signal)
        applyDetails(details, names)
      },
      (e) => setFailedError(errorMessage(e)),
    )
  }, [applyDetails, runLocked])

  useEffect(() => {
    // The effect can re-run with state kept (Fast Refresh, <Activity>): do not
    // replace already loaded pages with page 0 again.
    if (!initialDoneRef.current) {
      // fetchInitial sets state only after `await fetch`, never synchronously.
      // oxlint-disable-next-line react/set-state-in-effect
      void fetchInitial()
    }
    return () => {
      initialCtrlRef.current?.abort()
      moreCtrlRef.current?.abort()
      moreCtrlRef.current = null
      loadingMoreRef.current = false
    }
  }, [fetchInitial])

  return {
    pokemon,
    status,
    error,
    isLoadingMore,
    loadMoreError,
    failedNames,
    failedError,
    hasMore,
    loadMore,
    retry,
    retryFailed,
  }
}
