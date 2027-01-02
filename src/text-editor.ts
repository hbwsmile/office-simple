import { sourcePathLabel } from './desktop.ts'
import { editorSave, type EditorHost } from './editor-save.ts'
import { t } from './i18n.ts'
import { downloadBlob, escapeHtml } from './ids.ts'
import { mimeOf } from './media.ts'
import { encodeTextBytes, isTextFormat } from './text-codec.ts'

function inlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
}

function renderMarkdown(source: string): string {
  const lines = source.replaceAll('\r\n', '\n').split('\n')
  const html: string[] = []
  let inCode = false
  let code: string[] = []
  let inList = false

  const closeList = () => {
    if (inList) {
      html.push('</ul>')
      inList = false
    }
  }

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (inCode) {
        html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
        code = []
        inCode = false
      } else {
        closeList()
        inCode = true
      }
      continue
    }
    if (inCode) {
      code.push(line)
      continue
    }
    if (/^\s*[-*]\s+/.test(line)) {
      if (!inList) {
        html.push('<ul>')
        inList = true
      }
      html.push(`<li>${inlineMarkdown(line.replace(/^\s*[-*]\s+/, ''))}</li>`)
      continue
    }
    closeList()
    if (!line.trim()) {
      html.push('')
      continue
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      html.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`)
      continue
    }
    html.push(`<p>${inlineMarkdown(line)}</p>`)
  }
  if (inCode) html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
  closeList()
  return html.join('\n')
}

export function renderText(root: HTMLElement, host: EditorHost): () => void {
  const file = host.file
  if (!file.textDoc) file.textDoc = { text: '', encoding: 'utf-8' }
  const isMarkdown = file.sourceFormat === 'md'

  root.innerHTML = `
    <div class="editor-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">${t('editor.back')}</button>
        <input class="title-input" value="${file.title.replaceAll('"', '&quot;')}" />
        <span class="save-state" data-save>${t('editor.saved')}</span>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        ${isMarkdown ? `<button class="ghost" data-act="preview">${t('editor.preview')}</button>` : ''}
        <button class="ghost" data-act="export">${t('editor.exportText')}</button>
        <button class="primary" data-act="save">${t('editor.save')}</button>
      </header>
      <div class="text-wrap">
        <textarea class="text-editor" data-text spellcheck="false"></textarea>
        <article class="markdown-preview" data-preview hidden></article>
      </div>
    </div>
  `

  const titleInput = root.querySelector<HTMLInputElement>('.title-input')!
  const saveState = root.querySelector<HTMLElement>('[data-save]')!
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  const editor = root.querySelector<HTMLTextAreaElement>('[data-text]')!
  const preview = root.querySelector<HTMLElement>('[data-preview]')!
  const previewBtn = root.querySelector<HTMLButtonElement>('[data-act="preview"]')
  pathEl.textContent = sourcePathLabel(file)
  editor.value = file.textDoc.text

  let showingPreview = false

  const { persist, schedule } = editorSave(host, saveState, () => {
    file.title = titleInput.value.trim() || t('untitled.text')
    file.textDoc = { text: editor.value, encoding: file.textDoc?.encoding ?? 'utf-8' }
  })

  const showPreview = (on: boolean) => {
    showingPreview = on
    editor.hidden = on
    preview.hidden = !on
    if (previewBtn) previewBtn.textContent = on ? t('editor.edit') : t('editor.preview')
    if (on) preview.innerHTML = renderMarkdown(editor.value)
  }

  editor.addEventListener('input', schedule)
  titleInput.addEventListener('input', schedule)
  root.querySelector('[data-act="back"]')!.addEventListener('click', host.onBack)
  root.querySelector('[data-act="export"]')!.addEventListener('click', async () => {
    if (!await persist()) return
    const format = file.sourceFormat && isTextFormat(file.sourceFormat) ? file.sourceFormat : 'txt'
    const bytes = encodeTextBytes(editor.value, file.textDoc!.encoding)
    await downloadBlob(new Blob([bytes.slice()], { type: mimeOf(format) }), `${file.title}.${format}`)
  })
  root.querySelector('[data-act="save"]')!.addEventListener('click', () => {
    void persist()
  })
  previewBtn?.addEventListener('click', () => showPreview(!showingPreview))

  const onKey = (ev: KeyboardEvent) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault()
      void persist()
    }
  }
  window.addEventListener('keydown', onKey)

  return () => {
    window.removeEventListener('keydown', onKey)
  }
}
