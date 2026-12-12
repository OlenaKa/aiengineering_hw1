import { MIN_TYPE_ABILITY_QUERY } from '../utils/search'

interface Props {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: Props) {
  return (
    <div role="search" className="mb-6">
      <label htmlFor="pokemon-search" className="sr-only">
        Пошук покемонів
      </label>
      <div className="relative">
        <input
          id="pokemon-search"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ім'я, тип або можливість"
          autoComplete="off"
          aria-describedby="pokemon-search-hint"
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 pr-10 text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:ring-cyan-800 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Очистити пошук"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-xl text-gray-400 hover:text-gray-700 focus:outline-none focus-visible:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 dark:focus-visible:text-slate-200"
          >
            ×
          </button>
        )}
      </div>
      <p id="pokemon-search-hint" className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
        Типи й можливості шукаються від {MIN_TYPE_ABILITY_QUERY} символів.
      </p>
    </div>
  )
}
