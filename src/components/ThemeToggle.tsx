import type { Theme } from '../utils/theme'

interface Props {
  theme: Theme
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: Props) {
  const label =
    theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl hover:bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 dark:hover:bg-white/10 dark:focus-visible:ring-slate-300"
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  )
}
