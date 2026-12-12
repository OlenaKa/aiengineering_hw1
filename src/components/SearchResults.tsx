import type { Pokemon } from '../types'
import { usePokemonSearch } from '../hooks/usePokemonSearch'
import { formatName } from '../utils/formatName'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'
import { NoResults } from './NoResults'
import { PokemonGrid } from './PokemonGrid'

interface Props {
  /** Normalized query, used for the search. */
  query: string
  /** What the user typed, shown in messages. */
  label: string
  onSelect: (pokemon: Pokemon) => void
}

/** `ability/solar-power` → `можливість Solar power` */
function formatLookup(key: string): string {
  const [kind, name] = key.split('/')
  return `${kind === 'type' ? 'тип' : 'можливість'} ${formatName(name)}`
}

/** Render with `key={query}` so every new query starts from a fresh state. */
export function SearchResults({ query, label, onSelect }: Props) {
  const {
    status,
    error,
    matches,
    failedLookups,
    failedLookupsError,
    retryLookups,
    ...grid
  } = usePokemonSearch(query)

  if (status === 'loading') return <Loader label="Шукаю…" />

  if (status === 'error') {
    return (
      <ErrorMessage
        title="Не вдалося виконати пошук"
        message={error ?? 'Невідома помилка'}
        onRetry={grid.retry}
      />
    )
  }

  const lookupsError = failedLookups.length > 0 && (
    <ErrorMessage
      title={`Не вдалося перевірити деякі типи й можливості (${failedLookups.length})`}
      message={`${failedLookups.map(formatLookup).join(', ')}${failedLookupsError ? ` — ${failedLookupsError}` : ''}`}
      onRetry={retryLookups}
    />
  )

  if (matches.length === 0) {
    return (
      <>
        {lookupsError}
        <NoResults query={label} />
      </>
    )
  }

  return (
    <>
      {lookupsError}
      <p className="mb-3 text-sm text-gray-600 dark:text-slate-400" aria-live="polite">
        Знайдено: {matches.length}
      </p>
      <PokemonGrid {...grid} onSelect={onSelect} />
    </>
  )
}
