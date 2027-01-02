import { t } from './i18n.ts'

export function isNativeApp(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export function isAndroidApp(): boolean {
  return isNativeApp() && /Android/i.test(navigator.userAgent)
}

export function isDesktopApp(): boolean {
  return isNativeApp() && !isAndroidApp()
}

export async function desktopInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<T>(cmd, args)
}

export async function desktopListen<T>(event: string, handler: (payload: T) => void): Promise<() => void> {
  const { listen } = await import('@tauri-apps/api/event')
  return listen<T>(event, (ev) => handler(ev.payload))
}

export function sourcePathLabel(file: { sourcePath?: string }): string {
  return file.sourcePath ? t('viewer.saveTo', { path: file.sourcePath }) : ''
}
