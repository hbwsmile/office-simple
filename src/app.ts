import { renderAbout } from './about.ts'
import { getFile } from './db.ts'
import { isAndroidApp } from './desktop.ts'
import { documentTabs } from './document-tabs.ts'
import type { EditorHost } from './editor-save.ts'
import { renderHome } from './home.ts'
import {
  applyDocumentLanguage,
  currentLang,
  setLang,
  syncNativeWindowTitle,
  t,
  type Lang,
} from './i18n.ts'
import { renderImage } from './image-viewer.ts'
import { bindOpenedFiles } from './open-disk.ts'
import { renderPdf } from './pdf-viewer.ts'
import { renderSheet } from './sheet.ts'
import { renderSlides } from './slides.ts'
import { renderText } from './text-editor.ts'
import type { OfficeFile } from './types.ts'
import { renderWriter } from './writer.ts'

export function startApp(root: HTMLElement): void {
  applyDocumentLanguage()
  void syncNativeWindowTitle()
  const view = document.createElement('div')
  view.className = 'document-view'
  const tabs = documentTabs(navigate, id => navigate(undefined, { closing: id }), {
    onAbout: () => navigate('about'),
    onLang: switchLanguage,
  })
  root.replaceChildren(tabs.bar, view)
  let active: EditorHost | undefined
  let cleanup: (() => void) | undefined
  let transitions = Promise.resolve()

  const fileHash = (file?: OfficeFile | 'about') => file === 'about' ? '#/about' : file ? `#/${file.kind}/${file.id}` : '#/'
  const goHome = () => navigate()
  const flush = () => {
    view.querySelector<HTMLInputElement>('[data-formula]')?.blur()
    return active?.flush?.() ?? true
  }

  async function switchLanguage(next: Lang) {
    if (next === currentLang()) return
    const saved = await flush()
    if (!saved) {
      alert(t('dialog.saveFailedKeep'))
      return
    }
    setLang(next)
    location.reload()
  }

  // Serialize user clicks, browser history and Windows file-open events.
  // Never discard the current editor or close its tab if saving fails.
  function navigate(target?: OfficeFile | string, options: { fromHistory?: boolean; closing?: string } = {}) {
    const { fromHistory, closing } = options
    transitions = transitions.then(async () => {
      if (closing && active?.file.id !== closing) {
        tabs.remove(closing)
        return
      }
      const next = closing ? tabs.neighbor(closing) : target
      if (active && active.file.id === next) return
      const showingAbout = !active && !!view.querySelector('.about-view')
      if (!next && !active && view.querySelector('.home')) return
      if (next === 'about' && showingAbout) return
      const about = next === 'about'
      const file = about || typeof next !== 'string' ? (about ? undefined : next) : await getFile(next)
      view.inert = true
      const saved = await flush()
      view.inert = false
      if (!saved) {
        if (fromHistory && active) history.pushState({ fromHome: true }, '', fileHash(active.file))
        alert(t('dialog.saveFailedKeep'))
        return
      }
      const hash = about ? '#/about' : fileHash(file)
      if ((location.hash || '#/') !== hash) {
        if (fromHistory) history.replaceState(history.state, '', hash)
        else if (isAndroidApp() && history.state?.fromHome) {
          // Keep just one native back gesture between any open tab and home.
          if (file) history.replaceState(history.state, '', hash)
          else history.back()
        } else history.pushState({ fromHome: !!file || about }, '', hash)
      }
      cleanup?.()
      cleanup = undefined
      active = undefined
      if (closing) tabs.remove(closing)
      if (!file && !about && typeof next === 'string') tabs.remove(next)
      view.replaceChildren()
      root.classList.toggle('editing', !!file)
      const position = tabs.select(file, about)
      if (about) {
        await renderAbout(view, { onBack: goHome, onLang: switchLanguage })
        return
      }
      if (!file) {
        await renderHome(view, {
          onOpen: navigate,
          onDelete: tabs.remove,
          onAbout: () => navigate('about'),
          onLang: switchLanguage,
        })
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
      title?.addEventListener('input', () => tabs.rename(file.id, title.value.trim() || t('untitled.generic')))
    }).catch(error => {
      view.inert = false
      console.error(error)
      if (fromHistory) history.replaceState(history.state, '', fileHash(active?.file))
      alert(t('dialog.readFailed'))
    })
    return transitions
  }

  const route = () => {
    const hash = location.hash || '#/'
    if (hash === '#/about' || hash.startsWith('#/about/')) {
      void navigate('about', { fromHistory: true })
      return
    }
    void navigate(hash.split('/')[2], { fromHistory: true })
  }
  window.addEventListener('hashchange', route)
  if (isAndroidApp()) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void flush()
    })
  }
  const boot = Promise.resolve().then(route)
  void bindOpenedFiles(async (target) => {
    await boot
    return navigate(target)
  }, tabs.idForPath)
}
