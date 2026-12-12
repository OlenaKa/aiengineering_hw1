import { useState } from 'react'
import { ErrorMessage } from './components/ErrorMessage'
import { Loader } from './components/Loader'
import { PokemonModal } from './components/PokemonModal'
import { PokemonGrid } from './components/PokemonGrid'
import { SearchBar } from './components/SearchBar'
import { SearchResults } from './components/SearchResults'
import { ThemeToggle } from './components/ThemeToggle'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { usePokemonList } from './hooks/usePokemonList'
import { useTheme } from './hooks/useTheme'
import type { Pokemon } from './types'
import { normalizeQuery } from './utils/search'

export default function App() {
  const { status, error, ...grid } = usePokemonList()
  const { theme, toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query.trim(), 300)
  const searchQuery = normalizeQuery(debouncedQuery)
  const [selected, setSelected] = useState<Pokemon | null>(null)

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-slate-900">
      <header className="bg-[oklch(0.82_0.11_204.22)] text-slate-900 shadow dark:bg-slate-800 dark:text-slate-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5">
          <div>
            <h1 className="text-2xl font-bold">Покленд</h1>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Каталог покемонів з PokeAPI
            </p>
          </div>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <SearchBar value={query} onChange={setQuery} />

        {searchQuery ? (
          <SearchResults
            key={searchQuery}
            query={searchQuery}
            label={debouncedQuery}
            onSelect={setSelected}
          />
        ) : (
          <>
            {status === 'loading' && <Loader />}

            {status === 'error' && (
              <ErrorMessage
                message={error ?? 'Невідома помилка'}
                onRetry={grid.retry}
              />
            )}

            {status === 'success' && <PokemonGrid {...grid} onSelect={setSelected} />}
          </>
        )}
      </main>

      {selected && (
        <PokemonModal
          key={selected.id}
          pokemon={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
