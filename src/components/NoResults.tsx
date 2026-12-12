interface Props {
  query: string
}

export function NoResults({ query }: Props) {
  return (
    <div
      role="status"
      className="mx-auto my-6 max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-800"
    >
      <p className="font-semibold text-gray-800 dark:text-slate-100">
        За запитом «{query}» нічого не знайдено
      </p>
      <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
        Спробуйте інше ім'я, тип (наприклад, fire) або можливість (наприклад,
        overgrow).
      </p>
    </div>
  )
}
