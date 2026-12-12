import type { Pokemon } from '../types'
import { formatName } from '../utils/formatName'
import { ErrorMessage } from './ErrorMessage'
import { PokemonCard } from './PokemonCard'

interface Props {
  pokemon: Pokemon[]
  hasMore: boolean
  isLoadingMore: boolean
  loadMoreError: string | null
  failedNames: string[]
  failedError: string | null
  loadMore: () => void
  retry: () => void
  retryFailed: () => void
}

/** Cards, errors of partly loaded pages and the "Ще" button. */
export function PokemonGrid({
  pokemon,
  hasMore,
  isLoadingMore,
  loadMoreError,
  failedNames,
  failedError,
  loadMore,
  retry,
  retryFailed,
}: Props) {
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pokemon.map((p) => (
          <li key={p.id}>
            <PokemonCard pokemon={p} />
          </li>
        ))}
      </ul>

      {failedNames.length > 0 && (
        <ErrorMessage
          title={`Не вдалося завантажити деяких покемонів (${failedNames.length})`}
          message={`${failedNames.map(formatName).join(', ')}${failedError ? ` — ${failedError}` : ''}`}
          onRetry={retryFailed}
        />
      )}

      {loadMoreError ? (
        <ErrorMessage message={loadMoreError} onRetry={retry} />
      ) : (
        hasMore && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="min-w-40 rounded-lg bg-red-600 px-6 py-2.5 font-medium text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              {isLoadingMore ? (
                <span className="flex items-center justify-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/50 border-t-white"
                  />
                  Завантаження…
                </span>
              ) : (
                'Ще'
              )}
            </button>
          </div>
        )
      )}
    </>
  )
}
