import type { AppView, UiMode } from './types'

/**
 * Views that make sense once the full set of transfer and automation options
 * is on screen. Simple mode keeps the workspace focused on copying and syncing.
 */
export const ADVANCED_ONLY_VIEWS: readonly AppView[] = ['history', 'schedules', 'presets']

export function isViewAvailable(view: AppView, uiMode: UiMode): boolean {
  return uiMode === 'advanced' || !ADVANCED_ONLY_VIEWS.includes(view)
}
