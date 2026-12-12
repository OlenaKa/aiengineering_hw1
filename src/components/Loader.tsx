interface Props {
  label?: string
}

export function Loader({ label = 'Завантаження…' }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-3 py-6 text-gray-600 dark:text-slate-300"
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin rounded-full border-4 border-gray-300 border-t-red-500 dark:border-slate-600 dark:border-t-red-500"
      />
      <span>{label}</span>
    </div>
  )
}
