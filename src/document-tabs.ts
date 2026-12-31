import './navigation.css'
import { pathKey } from './path-key.ts'
import { KIND_LABEL, type OfficeFile } from './types.ts'

export type ReadingPosition = {
  top?: number
  left?: number
  scale?: number
  outline?: boolean
}

// Only keep lightweight tab metadata. Inactive PDFs must release their
// canvases, worker and original bytes, especially on mobile.
export function documentTabs(open: (id?: string) => void, close: (id: string) => void) {
  const tabs = new Map<string, { node: HTMLElement; position: ReadingPosition; path?: string }>()
  const bar = document.createElement('nav')
  bar.className = 'document-tabs'
  bar.setAttribute('aria-label', '已打开的文件')
  bar.hidden = true
  bar.innerHTML = `
    <button class="tab-home" title="回到首页，打开其他文件">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 10 12 3 21 10V21H15V14H9V21H3Z"/>
      </svg>首页
    </button>
    <div class="tab-list"></div>`
  const home = bar.querySelector('button')!
  const list = bar.querySelector<HTMLElement>('.tab-list')!
  home.onclick = () => open()

  function rename(id: string, title: string) {
    const tab = tabs.get(id)
    if (!tab) return
    tab.node.querySelector('.tab-title')!.textContent = title
    tab.node.querySelector('button')!.title = title
    tab.node.querySelector('.tab-close')!.setAttribute('aria-label', `关闭标签：${title}`)
  }

  function select(file?: OfficeFile) {
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    if (!file) {
      home.setAttribute('aria-current', 'page')
      return
    }
    home.removeAttribute('aria-current')
    const { id, kind, title } = file
    let tab = tabs.get(id)
    if (!tab) {
      const node = document.createElement('div')
      node.className = 'file-tab'
      node.innerHTML = `
        <button class="tab-open"><span class="tab-kind"></span><span class="tab-title"></span></button>
        <button class="tab-close" title="关闭标签">×</button>`
      node.querySelector('.tab-kind')!.textContent = KIND_LABEL[kind]
      node.querySelector<HTMLButtonElement>('.tab-open')!.onclick = () => open(id)
      node.querySelector<HTMLButtonElement>('.tab-close')!.onclick = () => close(id)
      list.append(node)
      tab = { node, position: {}, path: file.sourcePath ? pathKey(file.sourcePath) : undefined }
      tabs.set(id, tab)
    }
    bar.hidden = false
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
    const key = pathKey(path)
    for (const [id, tab] of tabs) {
      if (tab.path === key) return id
    }
  }
  return { bar, select, rename, remove, neighbor, idForPath }
}
