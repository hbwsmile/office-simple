import { saveAppCopy, writeBackToSource } from './db.ts'
import { userErrorMessage } from './errors.ts'
import type { OfficeFile } from './types.ts'

export type EditorHost = {
  file: OfficeFile
  onBack: () => void
  onChange: (file: OfficeFile) => void
  flush?: () => Promise<boolean>
}

// Drain edits to the app copy while editing. Source files are updated only via saveToSource.
export function editorSave(host: EditorHost, state: HTMLElement, readEditor: () => void) {
  let timer = 0
  let dirty = false
  let pending: Promise<boolean> | undefined

  const drainCache = async () => {
    try {
      while (dirty) {
        window.clearTimeout(timer)
        dirty = false
        state.textContent = '保存中…'
        readEditor()
        await saveAppCopy(host.file)
        host.onChange(host.file)
      }
      state.textContent = '已保存'
      return true
    } catch (error) {
      console.error(error)
      dirty = true
      state.textContent = '保存失败'
      return false
    } finally {
      pending = undefined
    }
  }
  const flush = () => {
    if (pending) return pending
    if (!dirty) return Promise.resolve(true)
    pending = Promise.resolve().then(drainCache)
    return pending
  }
  host.flush = flush
  const persist = () => {
    dirty = true
    return flush()
  }
  const saveToSource = async () => {
    dirty = true
    const cached = await flush()
    if (!cached) return false
    if (!host.file.sourcePath) return true
    state.textContent = '写回中…'
    try {
      readEditor()
      await saveAppCopy(host.file)
      await writeBackToSource(host.file)
      host.onChange(host.file)
      state.textContent = '已保存到原件'
      return true
    } catch (error) {
      console.error(error)
      state.textContent = '已保存（原件未更新）'
      alert(userErrorMessage(error, '写回原件失败'))
      return true
    }
  }
  const schedule = () => {
    dirty = true
    state.textContent = '未保存'
    window.clearTimeout(timer)
    timer = window.setTimeout(flush, 400)
  }
  return { persist, schedule, saveToSource }
}