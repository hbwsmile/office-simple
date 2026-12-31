import { saveFile } from './db.ts'
import { sourcePathLabel } from './desktop.ts'
import { downloadBlob, pickFile } from './ids.ts'
import { exportDocx, importDocx } from './io.ts'
import { sanitizeHtml } from './sanitize.ts'
import type { OfficeFile } from './types.ts'

type WriterHost = {
  file: OfficeFile
  onBack: () => void
  onChange: (file: OfficeFile) => void
}

export function renderWriter(root: HTMLElement, host: WriterHost): () => void {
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

  let timer = 0
  const persist = async () => {
    file.title = titleInput.value.trim() || '未命名文档'
    file.writer = { html: sanitizeHtml(paper.innerHTML) }
    saveState.textContent = '保存中…'
    try {
      await saveFile(file)
      host.onChange(file)
      saveState.textContent = '已保存'
    } catch (err) {
      saveState.textContent = '保存失败'
      throw err
    }
  }
  const schedule = () => {
    saveState.textContent = '未保存'
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      void persist()
    }, 400)
  }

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
    if (act === 'back') {
      void persist().then(host.onBack)
    }
    if (act === 'save') void persist()
    if (act === 'export') {
      void persist().then(async () => {
        const blob = await exportDocx(file.writer!, file.title)
        downloadBlob(blob, `${file.title}.docx`)
      })
    }
    if (act === 'import') {
      void pickFile('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document').then(async (picked) => {
        if (!picked) return
        const imported = await importDocx(await picked.arrayBuffer())
        paper.innerHTML = imported.html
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
    window.clearTimeout(timer)
    window.removeEventListener('keydown', onKey)
    void persist()
  }
}
