import { sourcePathLabel } from './desktop.ts'
import type { ReadingPosition } from './document-tabs.ts'
import { editorSave, type EditorHost } from './editor-save.ts'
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
        <button class="ghost" data-act="back">返回</button>
        <input class="title-input" value="${file.title.replaceAll('"', '&quot;')}" />
        <span class="save-state" data-save>已保存</span>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <button class="ghost" data-act="import">导入 .docx</button>
        <button class="ghost" data-act="export">导出 .docx</button>
        <button class="primary" data-act="save">保存</button>
      </header>
      <div class="toolbar" data-toolbar>
        <button data-cmd="undo" title="撤销">撤销</button>
        <button data-cmd="redo" title="重做">重做</button>
        <span class="sep"></span>
        <select data-block>
          <option value="p">正文</option>
          <option value="h1">标题 1</option>
          <option value="h2">标题 2</option>
          <option value="h3">标题 3</option>
          <option value="h4">标题 4</option>
          <option value="h5">标题 5</option>
          <option value="h6">标题 6</option>
        </select>
        <button data-cmd="bold"><b>加粗</b></button>
        <button data-cmd="italic"><i>斜体</i></button>
        <button data-cmd="underline"><u>下划线</u></button>
        <span class="sep"></span>
        <button data-cmd="insertUnorderedList">项目符号</button>
        <button data-cmd="insertOrderedList">编号</button>
        <span class="sep"></span>
        <button data-cmd="justifyLeft">左对齐</button>
        <button data-cmd="justifyCenter">居中</button>
        <button data-cmd="justifyRight">右对齐</button>
        <span class="sep"></span>
        <button data-act="table">插入表格</button>
        <button data-act="image">插入图片</button>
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
    outline.hint(next.length ? '' : '暂无标题。选中段落，在工具栏中设置“标题 1”等样式，即可生成目录。')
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

  const { persist, schedule, saveToSource } = editorSave(host, saveState, () => {
    file.title = titleInput.value.trim() || '未命名文档'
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
          cmd('insertHTML', `<img src="${String(reader.result)}" alt="插图" />`)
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
    if (act === 'save') void saveToSource()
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
      void saveToSource()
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
