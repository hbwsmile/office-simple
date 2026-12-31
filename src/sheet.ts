import { saveFile } from './db.ts'
import { sourcePathLabel } from './desktop.ts'
import { addrOf, colLabel, evaluateWorkbook } from './formula.ts'
import { downloadBlob, pickFile } from './ids.ts'
import { exportXlsx, importXlsx } from './io.ts'
import type { CellAlign, OfficeFile, SheetCell } from './types.ts'

type SheetHost = {
  file: OfficeFile
  onBack: () => void
  onChange: (file: OfficeFile) => void
}

export function renderSheet(root: HTMLElement, host: SheetHost): () => void {
  const file = host.file
  if (!file.sheet) file.sheet = { rows: 60, cols: 16, cells: {} }
  const doc = file.sheet

  root.innerHTML = `
    <div class="editor-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">返回</button>
        <input class="title-input" value="${file.title.replaceAll('"', '&quot;')}" />
        <span class="save-state" data-save>已保存</span>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <button class="ghost" data-act="import">导入 .xlsx</button>
        <button class="ghost" data-act="export">导出 .xlsx</button>
        <button class="primary" data-act="save">保存</button>
      </header>
      <div class="toolbar">
        <button data-fmt="bold"><b>加粗</b></button>
        <button data-fmt="italic"><i>斜体</i></button>
        <button data-fmt="underline"><u>下划线</u></button>
        <span class="sep"></span>
        <button data-align="left">左对齐</button>
        <button data-align="center">居中</button>
        <button data-align="right">右对齐</button>
        <span class="sep"></span>
        <label class="color-lab">填充 <input type="color" data-fill value="#f4efe4" /></label>
        <label class="color-lab">文字 <input type="color" data-color value="#1e3d36" /></label>
        <button data-act="clear">清除格式</button>
      </div>
      <div class="formula-bar">
        <span class="cell-ref" data-ref>A1</span>
        <input data-formula enterkeyhint="next" autocomplete="off" placeholder="输入内容或公式，例如 =SUM(A1:A3)" />
      </div>
      <div class="grid-wrap" data-grid></div>
    </div>
  `

  const grid = root.querySelector<HTMLElement>('[data-grid]')!
  const formulaInput = root.querySelector<HTMLInputElement>('[data-formula]')!
  const refEl = root.querySelector<HTMLElement>('[data-ref]')!
  const titleInput = root.querySelector<HTMLInputElement>('.title-input')!
  const saveState = root.querySelector<HTMLElement>('[data-save]')!
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = sourcePathLabel(file)

  let sel = { col: 0, row: 0 }
  let editing = false
  let timer = 0

  const persist = async () => {
    file.title = titleInput.value.trim() || '未命名表格'
    file.sheet = doc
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

  const cellAt = (addr: string): SheetCell => {
    if (!doc.cells[addr]) doc.cells[addr] = { raw: '' }
    return doc.cells[addr]
  }

  const paint = () => {
    const evaluated = evaluateWorkbook(doc)
    const table = document.createElement('table')
    table.className = 'sheet-grid'
    const head = document.createElement('tr')
    head.append(document.createElement('th'))
    for (let c = 0; c < doc.cols; c += 1) {
      const th = document.createElement('th')
      th.textContent = colLabel(c)
      head.append(th)
    }
    table.append(head)
    for (let r = 0; r < doc.rows; r += 1) {
      const tr = document.createElement('tr')
      const rh = document.createElement('th')
      rh.textContent = String(r + 1)
      tr.append(rh)
      for (let c = 0; c < doc.cols; c += 1) {
        const addr = addrOf(c, r)
        const td = document.createElement('td')
        td.dataset.addr = addr
        td.dataset.col = String(c)
        td.dataset.row = String(r)
        const cell = doc.cells[addr]
        td.textContent = evaluated[addr]?.display ?? cell?.raw ?? ''
        if (cell?.bold) td.style.fontWeight = '700'
        if (cell?.italic) td.style.fontStyle = 'italic'
        if (cell?.underline) td.style.textDecoration = 'underline'
        if (cell?.align) td.style.textAlign = cell.align
        if (cell?.fill) td.style.background = cell.fill
        if (cell?.color) td.style.color = cell.color
        if (c === sel.col && r === sel.row) td.classList.add('selected')
        tr.append(td)
      }
      table.append(tr)
    }
    grid.replaceChildren(table)
    const addr = addrOf(sel.col, sel.row)
    refEl.textContent = addr
    if (!editing) formulaInput.value = doc.cells[addr]?.raw ?? ''
  }

  const commitFormula = () => {
    const addr = addrOf(sel.col, sel.row)
    const cell = cellAt(addr)
    cell.raw = formulaInput.value
    if (!cell.raw && !cell.bold && !cell.fill) delete doc.cells[addr]
    editing = false
    paint()
    schedule()
  }

  grid.addEventListener('mousedown', (ev) => {
    const td = (ev.target as HTMLElement).closest('td')
    if (!td) return
    // A tap synthesizes mousedown after scrolling has been ruled out. Commit
    // to the old address before blur or selection can change it.
    ev.preventDefault()
    if (editing) commitFormula()
    const sameCell = td.dataset.addr === refEl.textContent
    sel = { col: Number(td.dataset.col), row: Number(td.dataset.row) }
    editing = false
    paint()
    if (sameCell || !matchMedia('(pointer: coarse)').matches || document.activeElement === formulaInput) {
      editing = true
      formulaInput.focus({ preventScroll: true })
      formulaInput.select()
    }
  })

  grid.addEventListener('dblclick', (ev) => {
    const td = (ev.target as HTMLElement).closest('td')
    if (!td) return
    editing = true
    formulaInput.focus()
    formulaInput.select()
  })

  formulaInput.addEventListener('focus', () => {
    editing = true
  })
  formulaInput.addEventListener('keydown', (ev) => {
    if (ev.isComposing) return
    if (ev.key === 'Enter') {
      ev.preventDefault()
      commitFormula()
      sel.row = Math.min(doc.rows - 1, sel.row + 1)
      paint()
      editing = true
      formulaInput.select()
      grid.querySelector('.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    if (ev.key === 'Escape') {
      editing = false
      paint()
    }
  })
  formulaInput.addEventListener('blur', () => {
    if (editing) commitFormula()
  })

  const applyFmt = (mut: (cell: SheetCell) => void) => {
    mut(cellAt(addrOf(sel.col, sel.row)))
    paint()
    schedule()
  }

  root.querySelector('.toolbar')!.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button')
    if (!btn) return
    const fmt = btn.getAttribute('data-fmt')
    const align = btn.getAttribute('data-align') as CellAlign | null
    const act = btn.getAttribute('data-act')
    if (fmt === 'bold') applyFmt((c) => { c.bold = !c.bold })
    if (fmt === 'italic') applyFmt((c) => { c.italic = !c.italic })
    if (fmt === 'underline') applyFmt((c) => { c.underline = !c.underline })
    if (align) applyFmt((c) => { c.align = align })
    if (act === 'clear') {
      applyFmt((c) => {
        delete c.bold
        delete c.italic
        delete c.underline
        delete c.align
        delete c.fill
        delete c.color
      })
    }
  })
  root.querySelector<HTMLInputElement>('[data-fill]')!.addEventListener('input', (ev) => {
    applyFmt((c) => { c.fill = (ev.target as HTMLInputElement).value })
  })
  root.querySelector<HTMLInputElement>('[data-color]')!.addEventListener('input', (ev) => {
    applyFmt((c) => { c.color = (ev.target as HTMLInputElement).value })
  })

  root.querySelector('.topbar')!.addEventListener('click', (ev) => {
    const act = (ev.target as HTMLElement).closest('button')?.getAttribute('data-act')
    if (act === 'back') void persist().then(host.onBack)
    if (act === 'save') void persist()
    if (act === 'export') {
      void persist().then(async () => {
        downloadBlob(await exportXlsx(doc), `${file.title}.xlsx`)
      })
    }
    if (act === 'import') {
      void pickFile('.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').then(async (picked) => {
        if (!picked) return
        const imported = await importXlsx(await picked.arrayBuffer())
        doc.rows = imported.rows
        doc.cols = imported.cols
        doc.cells = imported.cells
        file.title = picked.name.replace(/\.xlsx$/i, '') || file.title
        titleInput.value = file.title
        paint()
        schedule()
      })
    }
  })

  titleInput.addEventListener('input', schedule)
  titleInput.addEventListener('keydown', (ev) => ev.stopPropagation())

  const onKey = (ev: KeyboardEvent) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault()
      void persist()
      return
    }
    const target = ev.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
    if (editing) return
    if (ev.key === 'ArrowUp') sel.row = Math.max(0, sel.row - 1)
    else if (ev.key === 'ArrowDown') sel.row = Math.min(doc.rows - 1, sel.row + 1)
    else if (ev.key === 'ArrowLeft') sel.col = Math.max(0, sel.col - 1)
    else if (ev.key === 'ArrowRight') sel.col = Math.min(doc.cols - 1, sel.col + 1)
    else if (ev.key === 'Enter' || ev.key === 'F2') {
      editing = true
      formulaInput.focus()
      return
    } else if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey) {
      editing = true
      formulaInput.value = ev.key
      formulaInput.focus()
      return
    } else return
    ev.preventDefault()
    paint()
  }
  window.addEventListener('keydown', onKey)

  paint()

  return () => {
    if (editing) commitFormula()
    window.clearTimeout(timer)
    window.removeEventListener('keydown', onKey)
    void persist()
  }
}
