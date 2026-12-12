import type { Pokemon } from '../types'
import { formatName } from '../utils/formatName'
import { getTypeColor } from './typeColors'

interface Props {
  pokemon: Pokemon
}

export function PokemonCard({ pokemon }: Props) {
  const name = formatName(pokemon.name)

  return (
    <article
      data-testid="pokemon-card"
      className="flex flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md dark:bg-slate-800 dark:ring-slate-700"
    >
      <div className="flex aspect-square items-center justify-center rounded-xl bg-gray-50 dark:bg-slate-700/50">
        {pokemon.image ? (
          <img
            src={pokemon.image}
            alt={name}
            loading="lazy"
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <span className="text-sm text-gray-400 dark:text-slate-500">Немає зображення</span>
        )}
      </div>

      <p className="mt-3 text-xs font-medium text-gray-400 dark:text-slate-500">
        #{String(pokemon.id).padStart(3, '0')}
      </p>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">{name}</h2>

      <div className="mt-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Тип
        </h3>
        <ul className="mt-1 flex flex-wrap gap-1.5">
          {pokemon.types.map((type) => (
            <li
              key={type}
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getTypeColor(type)}`}
            >
              {type}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3">
        <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
          Можливості
        </h3>
        <ul className="mt-1 space-y-0.5 text-sm text-gray-700 dark:text-slate-300">
          {pokemon.abilities.map((ability) => (
            <li key={ability.name}>
              {formatName(ability.name)}
              {ability.hidden && (
                <span className="text-gray-400 dark:text-slate-500"> (прихована)</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
