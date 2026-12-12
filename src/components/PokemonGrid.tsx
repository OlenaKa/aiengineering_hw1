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
  onSelect: (pokemon: Pokemon) => void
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
  onSelect,
}: Props) {
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pokemon.map((p) => (
          <li key={p.id}>
            <PokemonCard pokemon={p} onSelect={onSelect} />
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
              className="min-w-40 rounded-lg bg-[oklch(0.82_0.11_204.22)] px-6 py-2.5 font-medium text-slate-900 shadow-sm hover:bg-[oklch(0.76_0.11_204.22)] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 dark:bg-slate-800 dark:text-slate-100 dark:ring-1 dark:ring-slate-700 dark:hover:bg-slate-700 dark:focus-visible:ring-cyan-500"
            >
              {isLoadingMore ? (
                <span className="flex items-center justify-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current"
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
