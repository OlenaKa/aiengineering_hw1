interface Props {
  title?: string
  message: string
  onRetry: () => void
}

export function ErrorMessage({
  title = 'Не вдалося завантажити покемонів',
  message,
  onRetry,
}: Props) {
  return (
    <div
      role="alert"
      className="mx-auto my-6 max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-center dark:border-red-900 dark:bg-red-950/40"
    >
      <p className="font-semibold text-red-700 dark:text-red-300">{title}</p>
      <p className="mt-1 text-sm text-red-600 dark:text-red-400">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        Спробувати ще раз
      </button>
    </div>
  )
}
