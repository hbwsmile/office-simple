import { saveFile } from './db.ts'
import { t } from './i18n.ts'
import type { OfficeFile } from './types.ts'

export type EditorHost = {
  file: OfficeFile
  onBack: () => void
  onChange: (file: OfficeFile) => void
  flush?: () => Promise<boolean>
}

// An autosave may still be writing a desktop source file when the user
// edits again or switches tabs. Drain changes in order before unmounting.
export function editorSave(host: EditorHost, state: HTMLElement, readEditor: () => void) {
  let timer = 0
  let dirty = false
  let pending: Promise<boolean> | undefined

  const drain = async () => {
    try {
      while (dirty) {
        window.clearTimeout(timer)
        dirty = false
        state.textContent = t('editor.saving')
        readEditor()
        await saveFile(host.file)
        host.onChange(host.file)
      }
      state.textContent = t('editor.saved')
      return true
    } catch (error) {
      console.error(error)
      dirty = true
      state.textContent = t('editor.saveFailed')
      return false
    } finally {
      pending = undefined
    }
  }
  const flush = () => {
    if (pending) return pending
    if (!dirty) return Promise.resolve(true)
    pending = Promise.resolve().then(drain)
    return pending
  }
  host.flush = flush
  const persist = () => {
    dirty = true
    return flush()
  }
  const schedule = () => {
    dirty = true
    state.textContent = t('editor.unsaved')
    window.clearTimeout(timer)
    timer = window.setTimeout(flush, 400)
  }
  return { persist, schedule }
}
