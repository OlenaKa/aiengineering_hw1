import { useEffect, useState } from 'react'
import { applyTheme, saveTheme, type Theme } from '../utils/theme'

/** The starting theme is set by the inline script in index.html. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Save only on the user's click, so an unsaved theme keeps following the system.
  const toggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    saveTheme(next)
    setTheme(next)
  }

  return { theme, toggleTheme }
}
