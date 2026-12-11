import { ErrorMessage } from './components/ErrorMessage'
import { Loader } from './components/Loader'
import { PokemonCard } from './components/PokemonCard'
import { usePokemonList } from './hooks/usePokemonList'
import { formatName } from './utils/formatName'

export default function App() {
  const {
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
  } = usePokemonList()

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-[oklch(0.82_0.11_204.22)] text-slate-900 shadow">
        <div className="mx-auto max-w-6xl px-4 py-5">
          <h1 className="text-2xl font-bold">Покленд</h1>
          <p className="text-sm text-slate-700">Каталог покемонів з PokeAPI</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {status === 'loading' && <Loader />}

        {status === 'error' && (
          <ErrorMessage message={error ?? 'Невідома помилка'} onRetry={retry} />
        )}

        {status === 'success' && (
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
        )}
      </main>
    </div>
  )
}
