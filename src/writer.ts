import { sourcePathLabel } from './desktop.ts'
import type { ReadingPosition } from './document-tabs.ts'
import { editorSave, type EditorHost } from './editor-save.ts'
import { t } from './i18n.ts'
import { downloadBlob, pickFile } from './ids.ts'
import { exportDocx, importDocx } from './io.ts'
import { createOutline } from './outline.ts'
import { sanitizeHtml } from './sanitize.ts'

export function renderWriter(root: HTMLElement, host: EditorHost, position: ReadingPosition = {}): () => void {
  const file = host.file
  if (!file.writer) file.writer = { html: '<p><br></p>' }

  root.innerHTML = `
    <div class="editor-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">${t('editor.back')}</button>
        <input class="title-input" value="${file.title.replaceAll('"', '&quot;')}" />
        <span class="save-state" data-save>${t('editor.saved')}</span>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <button class="ghost" data-act="import">${t('editor.importDocx')}</button>
        <button class="ghost" data-act="export">${t('editor.exportDocx')}</button>
        <button class="primary" data-act="save">${t('editor.save')}</button>
      </header>
      <div class="toolbar" data-toolbar>
        <button data-cmd="undo" title="${t('editor.undo')}">${t('editor.undo')}</button>
        <button data-cmd="redo" title="${t('editor.redo')}">${t('editor.redo')}</button>
        <span class="sep"></span>
        <select data-block>
          <option value="p">${t('editor.body')}</option>
          <option value="h1">${t('editor.heading', { level: 1 })}</option>
          <option value="h2">${t('editor.heading', { level: 2 })}</option>
          <option value="h3">${t('editor.heading', { level: 3 })}</option>
          <option value="h4">${t('editor.heading', { level: 4 })}</option>
          <option value="h5">${t('editor.heading', { level: 5 })}</option>
          <option value="h6">${t('editor.heading', { level: 6 })}</option>
        </select>
        <button data-cmd="bold"><b>${t('editor.bold')}</b></button>
        <button data-cmd="italic"><i>${t('editor.italic')}</i></button>
        <button data-cmd="underline"><u>${t('editor.underline')}</u></button>
        <span class="sep"></span>
        <button data-cmd="insertUnorderedList">${t('editor.bullets')}</button>
        <button data-cmd="insertOrderedList">${t('editor.numbers')}</button>
        <span class="sep"></span>
        <button data-cmd="justifyLeft">${t('editor.alignLeft')}</button>
        <button data-cmd="justifyCenter">${t('editor.alignCenter')}</button>
        <button data-cmd="justifyRight">${t('editor.alignRight')}</button>
        <span class="sep"></span>
        <button data-act="table">${t('editor.insertTable')}</button>
        <button data-act="image">${t('editor.insertImage')}</button>
      </div>
      <div class="paper-wrap">
        <article class="paper" contenteditable="true" data-paper></article>
      </div>
    </div>
  `

  const paper = root.querySelector<HTMLElement>('[data-paper]')!
  const titleInput = root.querySelector<HTMLInputElement>('.title-input')!
  const saveState = root.querySelector<HTMLElement>('[data-save]')!
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = sourcePathLabel(file)
  paper.innerHTML = sanitizeHtml(file.writer.html)

  const wrap = paper.parentElement!
  const outline = createOutline(root, wrap, position)
  wrap.scrollTop = position.top ?? 0
  let headings: { node: HTMLElement; title: string }[] = []
  const refreshHeadings = () => {
    const next = [...paper.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')]
      .map(node => ({ node, title: node.textContent.trim() }))
      .filter(item => item.title)
    outline.hint(next.length ? '' : t('editor.outlineEmpty'))
    if (next.length === headings.length && next.every(({ node, title }, i) =>
      headings[i].node === node && headings[i].title === title)) return
    headings = next
    outline.list.replaceChildren()
    for (const { node, title } of headings) {
      outline.add(title, Number(node.tagName[1]) - 1, () => {
        node.scrollIntoView({ block: 'start' })
        return true
      })
    }
  }
  refreshHeadings()
  const observer = new MutationObserver(refreshHeadings)
  observer.observe(paper, { subtree: true, childList: true, characterData: true })

  const { persist, schedule } = editorSave(host, saveState, () => {
    file.title = titleInput.value.trim() || t('untitled.writer')
    file.writer = { html: sanitizeHtml(paper.innerHTML) }
  })

  const cmd = (name: string, value?: string) => {
    paper.focus()
    document.execCommand(name, false, value)
    schedule()
  }

  root.querySelector('[data-toolbar]')!.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button')
    if (!btn) return
    const command = btn.getAttribute('data-cmd')
    const act = btn.getAttribute('data-act')
    if (command) cmd(command)
    if (act === 'table') {
      const html =
        '<table><tbody>' +
        Array.from({ length: 3 }, () => `<tr>${'<td><br></td>'.repeat(3)}</tr>`).join('') +
        '</tbody></table><p><br></p>'
      cmd('insertHTML', html)
    }
    if (act === 'image') {
      void pickFile('image/*').then(async (picked) => {
        if (!picked) return
        const reader = new FileReader()
        reader.onload = () => {
          if (!paper.isConnected) return
          cmd('insertHTML', `<img src="${String(reader.result)}" alt="${t('editor.imageAlt')}" />`)
        }
        reader.readAsDataURL(picked)
      })
    }
  })

  root.querySelector<HTMLSelectElement>('[data-block]')!.addEventListener('change', (ev) => {
    const value = (ev.target as HTMLSelectElement).value
    cmd('formatBlock', value)
  })

  root.querySelector('.topbar')!.addEventListener('click', (ev) => {
    const act = (ev.target as HTMLElement).closest('button')?.getAttribute('data-act')
    if (act === 'back') host.onBack()
    if (act === 'save') void persist()
    if (act === 'export') {
      void persist().then(async saved => {
        if (!saved) return
        const blob = await exportDocx(file.writer!, file.title)
        downloadBlob(blob, `${file.title}.docx`)
      })
    }
    if (act === 'import') {
      void pickFile('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document').then(async (picked) => {
        if (!picked) return
        const imported = await importDocx(await picked.arrayBuffer())
        if (!paper.isConnected) return
        paper.innerHTML = imported.html
        wrap.scrollTop = 0
        file.title = picked.name.replace(/\.docx$/i, '') || file.title
        titleInput.value = file.title
        schedule()
      })
    }
  })

  paper.addEventListener('input', schedule)
  titleInput.addEventListener('input', schedule)
  titleInput.addEventListener('keydown', (ev) => ev.stopPropagation())

  const onKey = (ev: KeyboardEvent) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault()
      void persist()
    }
  }
  window.addEventListener('keydown', onKey)

  return () => {
    position.top = wrap.scrollTop
    observer.disconnect()
    outline.dispose()
    window.removeEventListener('keydown', onKey)
  }
}
