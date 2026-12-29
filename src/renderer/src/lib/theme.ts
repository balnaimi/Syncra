import type { ThemePreference } from '@shared/types'

export function resolveIsDark(theme: ThemePreference): boolean {
  return (
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  )
}

export function applyThemePreference(theme: ThemePreference): void {
  const dark = resolveIsDark(theme)
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}
