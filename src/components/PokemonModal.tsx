import { useEffect, useId, useRef, type ReactNode } from 'react'
import { usePokemonDetails } from '../hooks/usePokemonDetails'
import type { Ability, Pokemon, PokemonFullDetails, SpeciesInfo } from '../types'
import { formatGeneration, formatName, formatNumber, formatStat } from '../utils/formatName'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'
import { getTypeColor } from './typeColors'

interface Props {
  /** What the card already shows: drawn at once, before the details arrive. */
  pokemon: Pokemon
  onClose: () => void
}

/** Render with `key={pokemon.id}`, so another Pokemon starts from a fresh state. */
export function PokemonModal({ pokemon, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  /** Whether the last mousedown was on the backdrop (see onClick below). */
  const pressedBackdropRef = useRef(false)
  const titleId = useId()
  const { status, data, error, isRetrying, retry } = usePokemonDetails(pokemon.id)
  const name = formatName(pokemon.name)
  const types = data?.types.length ? data.types : pokemon.types
  const artwork = data?.artwork ?? pokemon.image

  useEffect(() => {
    const dialog = dialogRef.current
    // An effect can run twice (StrictMode): opening an open dialog would throw.
    if (dialog && !dialog.open) dialog.showModal()

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  // close() (not unmounting) lets the browser return focus to the card.
  // Esc closes the dialog natively; both paths end in the `close` event.
  const close = () => dialogRef.current?.close()

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      // The dialog box itself only gets clicks on its backdrop: the content
      // wrapper fills the whole box. A drag that starts inside (selecting
      // text) and ends on the backdrop also fires a click on the dialog, so
      // the press must start on the backdrop too.
      onMouseDown={(e) => {
        pressedBackdropRef.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (pressedBackdropRef.current && e.target === e.currentTarget) close()
        pressedBackdropRef.current = false
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-slate-950/60 dark:bg-slate-800 dark:text-slate-100"
    >
      <div className="max-h-[90vh] overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-200 bg-white/95 px-5 py-4 backdrop-blur dark:border-slate-700 dark:bg-slate-800/95">
          <div>
            <p className="text-xs font-medium text-gray-400 dark:text-slate-500">
              #{String(pokemon.id).padStart(3, '0')}
            </p>
            <h2 id={titleId} className="text-2xl font-bold">
              {name}
            </h2>
            {data?.species?.genus && (
              <p className="text-sm text-gray-500 dark:text-slate-400">{data.species.genus}</p>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Закрити"
            title="Закрити (Esc)"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 dark:focus-visible:ring-cyan-500"
          >
            ×
          </button>
        </header>

        <div className="space-y-6 px-5 py-5">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="flex aspect-square w-full shrink-0 items-center justify-center rounded-xl bg-gray-50 sm:w-56 dark:bg-slate-700/50">
              {artwork ? (
                <img src={artwork} alt={name} className="h-full w-full object-contain p-3" />
              ) : (
                <span className="text-sm text-gray-400 dark:text-slate-500">Немає зображення</span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-4">
              <TypeList types={types} />
              {data?.species?.flavorText && (
                <p className="text-sm leading-relaxed text-gray-700 dark:text-slate-300">
                  {data.species.flavorText}
                </p>
              )}
              {data && <Basics data={data} />}
            </div>
          </div>

          {status === 'loading' && <Loader label="Завантажую деталі…" />}
          {status === 'error' && (
            <ErrorMessage
              title="Не вдалося завантажити деталі"
              message={error ?? 'Невідома помилка'}
              onRetry={retry}
            />
          )}
          {data && <Details data={data} isRetrying={isRetrying} onRetry={retry} />}
        </div>
      </div>
    </dialog>
  )
}

function TypeList({ types }: { types: string[] }) {
  if (types.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Типи">
      {types.map((type) => (
        <li
          key={type}
          className={`rounded-full px-3 py-0.5 text-sm font-medium ${getTypeColor(type)}`}
        >
          {type}
        </li>
      ))}
    </ul>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
        {title}
      </h3>
      {children}
    </section>
  )
}

type Row = [label: string, value: ReactNode | undefined]

/** Label–value list. Rows without a value are left out; no rows, no list. */
function Fields({ rows }: { rows: Row[] }) {
  const shown = rows.filter(
    (r): r is [string, ReactNode] => r[1] !== undefined && r[1] !== null && r[1] !== '',
  )
  if (shown.length === 0) return null
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {shown.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-gray-500 dark:text-slate-400">{label}</dt>
          <dd className="text-gray-900 dark:text-slate-100">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-md bg-gray-100 px-2 py-0.5 text-sm text-gray-700 dark:bg-slate-700 dark:text-slate-200"
        >
          {formatName(item)}
        </li>
      ))}
    </ul>
  )
}

function joinNames(list: string[]): string | undefined {
  return list.length > 0 ? list.map(formatName).join(', ') : undefined
}

function Basics({ data }: { data: PokemonFullDetails }) {
  const s = data.species
  const badges = [
    s?.isLegendary && 'Легендарний',
    s?.isMythical && 'Міфічний',
    s?.isBaby && 'Малюк',
  ].filter((b): b is string => Boolean(b))

  return (
    <>
      {badges.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {badges.map((b) => (
            <li
              key={b}
              className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
            >
              {b}
            </li>
          ))}
        </ul>
      )}
      <Fields
        rows={[
          ['Зріст', data.height !== undefined ? `${formatNumber(data.height)} м` : undefined],
          ['Вага', data.weight !== undefined ? `${formatNumber(data.weight)} кг` : undefined],
          ['Базовий досвід', data.baseExperience],
          ['Покоління', s?.generation && formatGeneration(s.generation)],
          ['Середовище', s?.habitat && formatName(s.habitat)],
          ['Колір', s?.color && formatName(s.color)],
          ['Форма тіла', s?.shape && formatName(s.shape)],
          ['Еволюціонує з', s?.evolvesFrom && formatName(s.evolvesFrom)],
          ['Порядковий номер', data.order],
          ['Основна форма', data.isDefault ? undefined : 'Ні'],
        ]}
      />
    </>
  )
}

function AbilityList({ abilities }: { abilities: Ability[] }) {
  return (
    <ul className="space-y-0.5 text-sm">
      {abilities.map((a) => (
        <li key={a.name}>
          {formatName(a.name)}
          {a.hidden && <span className="text-gray-400 dark:text-slate-500"> (прихована)</span>}
        </li>
      ))}
    </ul>
  )
}

function Stats({ data }: { data: PokemonFullDetails }) {
  const total = data.stats.reduce((sum, s) => sum + s.base, 0)
  const efforts = data.stats.filter((s) => s.effort > 0)
  return (
    <>
      <table className="w-full text-sm">
        <tbody>
          {data.stats.map((s) => (
            <tr key={s.name}>
              <th scope="row" className="w-32 py-0.5 pr-3 text-left font-normal text-gray-500 dark:text-slate-400">
                {formatStat(s.name)}
              </th>
              <td className="w-10 py-0.5 pr-3 text-right font-medium tabular-nums">{s.base}</td>
              <td className="py-0.5">
                <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-700">
                  <div
                    className="h-2 rounded-full bg-cyan-500"
                    style={{ width: `${Math.min(100, (s.base / 255) * 100)}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="pt-1 pr-3 text-left font-semibold">
              Разом
            </th>
            <td className="pt-1 pr-3 text-right font-semibold tabular-nums">{total}</td>
          </tr>
        </tbody>
      </table>
      {efforts.length > 0 && (
        <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
          Очки зусиль (EV): {efforts.map((s) => `${formatStat(s.name)} +${s.effort}`).join(', ')}
        </p>
      )}
    </>
  )
}

function Breeding({ s }: { s: SpeciesInfo }) {
  const gender = s.genderless
    ? 'Безстатевий'
    : s.femalePercent !== undefined
      ? `♀ ${formatNumber(s.femalePercent)}% / ♂ ${formatNumber(100 - s.femalePercent)}%`
      : undefined
  return (
    <Fields
      rows={[
        ['Стать', gender],
        ['Групи яєць', joinNames(s.eggGroups)],
        ['Цикли вилуплення', s.hatchCounter],
        ['Базове щастя', s.baseHappiness],
        ['Швидкість росту', s.growthRate && formatName(s.growthRate)],
        ['Шанс ловлі', s.captureRate !== undefined ? `${s.captureRate} / 255` : undefined],
      ]}
    />
  )
}

function Evolution({ branches, current }: { branches: string[][]; current: string }) {
  return (
    <ul className="space-y-1 text-sm">
      {branches.map((path) => (
        <li key={path.join('>')} className="flex flex-wrap items-center gap-1.5">
          {path.map((stage, i) => (
            <span key={stage} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true" className="text-gray-400 dark:text-slate-500">→</span>}
              <span className={stage === current ? 'font-semibold text-cyan-700 dark:text-cyan-400' : ''}>
                {formatName(stage)}
              </span>
            </span>
          ))}
        </li>
      ))}
    </ul>
  )
}

function Details({
  data,
  isRetrying,
  onRetry,
}: {
  data: PokemonFullDetails
  isRetrying: boolean
  onRetry: () => void
}) {
  const s = data.species
  const otherVarieties = s?.varieties.filter((v) => v !== data.name) ?? []
  const otherForms = data.forms.filter((f) => f !== data.name)

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {data.speciesError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 sm:col-span-2 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>Додаткові дані (опис, розведення, еволюція) не завантажилися: {data.speciesError}</span>
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="rounded-md bg-amber-600 px-3 py-1 font-medium text-white hover:bg-amber-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {isRetrying ? 'Завантаження…' : 'Спробувати ще раз'}
          </button>
        </div>
      )}

      {data.stats.length > 0 && (
        <Section title="Характеристики">
          <Stats data={data} />
        </Section>
      )}

      <div className="space-y-6">
        {data.abilities.length > 0 && (
          <Section title="Можливості">
            <AbilityList abilities={data.abilities} />
          </Section>
        )}
        {s && (
          <Section title="Розведення й ловля">
            <Breeding s={s} />
          </Section>
        )}
      </div>

      {s && s.evolutionBranches.length > 0 && (
        <Section title="Еволюція">
          <Evolution branches={s.evolutionBranches} current={s.name} />
        </Section>
      )}

      {data.pastTypes.length > 0 && (
        <Section title="Типи в минулих поколіннях">
          <Fields
            rows={data.pastTypes.map((p) => [
              `До ${formatGeneration(p.generation)} включно`,
              joinNames(p.types),
            ])}
          />
        </Section>
      )}

      {otherVarieties.length > 0 && (
        <Section title="Різновиди виду">
          <Chips items={otherVarieties} />
        </Section>
      )}

      {otherForms.length > 0 && (
        <Section title="Форми">
          <Chips items={otherForms} />
        </Section>
      )}

      {data.heldItems.length > 0 && (
        <Section title="Предмети в руках у дикій природі">
          <Chips items={data.heldItems} />
        </Section>
      )}

      {data.sprites.length > 0 && (
        <div className="sm:col-span-2">
          <Section title="Спрайти">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.sprites.map((sprite) => (
                <li
                  key={sprite.label}
                  className="flex flex-col items-center rounded-lg bg-gray-50 p-2 dark:bg-slate-700/50"
                >
                  <img
                    src={sprite.url}
                    alt={`${formatName(data.name)}: ${sprite.label}`}
                    loading="lazy"
                    className={`h-24 w-24 object-contain ${sprite.pixelArt ? '[image-rendering:pixelated]' : ''}`}
                  />
                  <span className="mt-1 text-center text-xs text-gray-500 dark:text-slate-400">
                    {sprite.label}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}

      {data.moves.length > 0 && (
        <details className="group sm:col-span-2">
          <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wide text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-200">
            Атаки ({data.moves.length})
          </summary>
          <div className="mt-2">
            <Chips items={data.moves} />
          </div>
        </details>
      )}
    </div>
  )
}
