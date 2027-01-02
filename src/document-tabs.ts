import './navigation.css'
import { bindChromeControls, chromeControlsHtml, kindLabel, t } from './i18n.ts'
import type { OfficeFile } from './types.ts'

export type ReadingPosition = {
  top?: number
  left?: number
  scale?: number
  outline?: boolean
}

type TabHost = {
  onAbout: () => void
  onLang: (lang: 'en' | 'zh') => void
}

// Only keep lightweight tab metadata. Inactive PDFs must release their
// canvases, worker and original bytes, especially on mobile.
export function documentTabs(open: (id?: string) => void, close: (id: string) => void, host: TabHost) {
  const tabs = new Map<string, { node: HTMLElement; position: ReadingPosition; path?: string }>()
  const bar = document.createElement('nav')
  bar.className = 'document-tabs'
  bar.setAttribute('aria-label', t('tabs.openFiles'))
  bar.hidden = true
  bar.innerHTML = `
    <button class="tab-home" title="${t('tabs.homeTitle')}">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 10 12 3 21 10V21H15V14H9V21H3Z"/>
      </svg>${t('tabs.home')}
    </button>
    <div class="tab-list"></div>
    ${chromeControlsHtml()}`
  const home = bar.querySelector('button')!
  const list = bar.querySelector<HTMLElement>('.tab-list')!
  home.onclick = () => open()
  bindChromeControls(bar, host)

  function rename(id: string, title: string) {
    const tab = tabs.get(id)
    if (!tab) return
    tab.node.querySelector('.tab-title')!.textContent = title
    tab.node.querySelector('button')!.title = title
    tab.node.querySelector('.tab-close')!.setAttribute('aria-label', t('tabs.closeNamed', { title }))
  }

  function select(file?: OfficeFile, about = false) {
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    home.removeAttribute('aria-current')
    if (!file) {
      bar.hidden = !about && !tabs.size
      if (!about) home.setAttribute('aria-current', 'page')
      return
    }
    bar.hidden = false
    const { id, kind, title } = file
    let tab = tabs.get(id)
    if (!tab) {
      const node = document.createElement('div')
      node.className = 'file-tab'
      node.innerHTML = `
        <button class="tab-open"><span class="tab-kind"></span><span class="tab-title"></span></button>
        <button class="tab-close" title="${t('tabs.close')}">×</button>`
      node.querySelector('.tab-kind')!.textContent = kindLabel(kind)
      node.querySelector<HTMLButtonElement>('.tab-open')!.onclick = () => open(id)
      node.querySelector<HTMLButtonElement>('.tab-close')!.onclick = () => close(id)
      list.append(node)
      tab = { node, position: {}, path: file.sourcePath }
      tabs.set(id, tab)
    }
    rename(id, title)
    tab.node.querySelector('button')!.setAttribute('aria-current', 'page')
    tab.node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return tab.position
  }

  function remove(id: string) {
    tabs.get(id)?.node.remove()
    tabs.delete(id)
    bar.hidden = !tabs.size
  }
  function neighbor(id: string) {
    const ids = [...tabs.keys()]
    const index = ids.indexOf(id)
    return ids[index + 1] ?? ids[index - 1]
  }
  function idForPath(path: string) {
    for (const [id, tab] of tabs) {
      if (tab.path === path) return id
    }
  }
  return { bar, select, rename, remove, neighbor, idForPath }
}
