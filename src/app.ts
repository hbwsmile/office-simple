import { getFile } from './db.ts'
import { isAndroidApp } from './desktop.ts'
import { documentTabs } from './document-tabs.ts'
import type { EditorHost } from './editor-save.ts'
import { renderHome } from './home.ts'
import { renderImage } from './image-viewer.ts'
import { bindOpenedFiles } from './open-disk.ts'
import { renderPdf } from './pdf-viewer.ts'
import { renderSheet } from './sheet.ts'
import { renderSlides } from './slides.ts'
import { renderText } from './text-editor.ts'
import type { OfficeFile } from './types.ts'
import { renderWriter } from './writer.ts'

export function startApp(root: HTMLElement): void {
  const view = document.createElement('div')
  view.className = 'document-view'
  const tabs = documentTabs(navigate, id => navigate(undefined, { closing: id }))
  root.replaceChildren(tabs.bar, view)
  let active: EditorHost | undefined
  let cleanup: (() => void) | undefined
  let transitions = Promise.resolve()

  const fileHash = (file?: OfficeFile) => file ? `#/${file.kind}/${file.id}` : '#/'
  const goHome = () => navigate()
  const flush = () => {
    view.querySelector<HTMLInputElement>('[data-formula]')?.blur()
    return active?.flush?.() ?? true
  }

  // Serialize user clicks, browser history and Windows file-open events.
  // Never discard the current editor or close its tab if saving fails.
  function navigate(
    target?: OfficeFile | string,
    options: { fromHistory?: boolean; closing?: string; external?: boolean } = {},
  ) {
    const { fromHistory, closing, external } = options
    transitions = transitions.then(async () => {
      if (closing && active?.file.id !== closing) {
        tabs.remove(closing)
        return
      }
      const next = closing ? tabs.neighbor(closing) : target
      if (active && active.file.id === next) return
      if (!next && !active && view.querySelector('.home')) return
      const file = typeof next === 'string' ? await getFile(next) : next
      if (external) {
        // Match 1.0.1: opening from Explorer must not block on autosave/write-back failures.
        void Promise.resolve(flush()).catch(() => undefined)
      } else {
        view.inert = true
        const saved = await flush()
        view.inert = false
        if (!saved) {
          if (fromHistory && active) history.pushState({ fromHome: true }, '', fileHash(active.file))
          alert('保存失败，已保留当前编辑。请检查存储空间或文件权限后重试。')
          return
        }
      }
      const hash = fileHash(file)
      if ((location.hash || '#/') !== hash) {
        if (fromHistory) history.replaceState(history.state, '', hash)
        else if (isAndroidApp() && history.state?.fromHome) {
          // Keep just one native back gesture between any open tab and home.
          if (file) history.replaceState(history.state, '', hash)
          else history.back()
        } else history.pushState({ fromHome: !!file }, '', hash)
      }
      cleanup?.()
      cleanup = undefined
      active = undefined
      if (closing) tabs.remove(closing)
      if (!file && typeof next === 'string') tabs.remove(next)
      view.replaceChildren()
      root.classList.toggle('editing', !!file)
      const position = tabs.select(file)
      if (!file) {
        await renderHome(view, { onOpen: navigate, onDelete: tabs.remove })
        return
      }
      const host: EditorHost = {
        file, onBack: goHome,
        onChange: saved => tabs.rename(saved.id, saved.title),
      }
      active = host
      if (file.kind === 'writer') cleanup = renderWriter(view, host, position)
      else if (file.kind === 'sheet') cleanup = renderSheet(view, host)
      else if (file.kind === 'slides') cleanup = renderSlides(view, host)
      else if (file.kind === 'pdf') cleanup = renderPdf(view, host, position)
      else if (file.kind === 'text') cleanup = renderText(view, host)
      else cleanup = renderImage(view, host)
      const title = view.querySelector<HTMLInputElement>('.title-input')
      title?.addEventListener('input', () => tabs.rename(file.id, title.value.trim() || '未命名'))
    }).catch(error => {
      view.inert = false
      console.error(error)
      if (fromHistory) history.replaceState(history.state, '', fileHash(active?.file))
      alert('无法读取文件，请稍后重试。')
    })
    return transitions
  }

  const route = () => navigate(location.hash.split('/')[2], { fromHistory: true })
  window.addEventListener('hashchange', route)
  if (isAndroidApp()) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void flush()
    })
  }
  const boot = route()
  void bindOpenedFiles(async (target, options) => {
    await boot
    return navigate(target, options)
  }, tabs.idForPath)
}
