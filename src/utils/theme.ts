export type Theme = 'light' | 'dark'

/** Also read by the inline script in index.html. */
export const THEME_STORAGE_KEY = 'theme'

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage may be blocked; the theme still works for this visit.
  }
}
