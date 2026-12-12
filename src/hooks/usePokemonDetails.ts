import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPokemonDetails } from '../api/details'
import type { PokemonFullDetails } from '../types'
import { errorMessage } from '../utils/errors'

export type DetailsStatus = 'loading' | 'success' | 'error'

/**
 * Full details of one Pokemon. The window using it is keyed by the id, so a
 * new Pokemon starts from a fresh state. The request is shared through a
 * cache and takes no AbortSignal; a stale answer is simply ignored.
 */
export function usePokemonDetails(id: number) {
  const [status, setStatus] = useState<DetailsStatus>('loading')
  const [data, setData] = useState<PokemonFullDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** Re-loading species data while the main data stays on screen. */
  const [isRetrying, setIsRetrying] = useState(false)
  const requestRef = useRef(0)

  // Sets state only after `await`, never synchronously.
  const load = useCallback(async () => {
    const request = ++requestRef.current
    try {
      const details = await fetchPokemonDetails(id)
      if (request !== requestRef.current) return
      setData(details)
      setError(null)
      setStatus('success')
    } catch (e: unknown) {
      if (request !== requestRef.current) return
      const message = errorMessage(e)
      // A failed retry must not hide details already on screen: keep them
      // and show the error in their "not loaded" note instead.
      setData((prev) => prev && { ...prev, speciesError: message })
      setStatus((prev) => (prev === 'success' ? 'success' : 'error'))
      setError(message)
    } finally {
      if (request === requestRef.current) setIsRetrying(false)
    }
  }, [id])

  const retry = useCallback(() => {
    if (data) {
      setIsRetrying(true)
    } else {
      setStatus('loading')
      setError(null)
    }
    void load()
  }, [data, load])

  useEffect(() => {
    const requests = requestRef
    // oxlint-disable-next-line react/set-state-in-effect
    void load()
    return () => {
      // Any answer that arrives after unmount is ignored.
      requests.current++
    }
  }, [load])

  return { status, data, error, isRetrying, retry }
}
