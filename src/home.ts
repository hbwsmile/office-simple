import { createFile, deleteFile, desktopStorageDir, listFiles } from './db.ts'
import { desktopInvoke, isAndroidApp, isDesktopApp } from './desktop.ts'
import { formatTime, pickFile } from './ids.ts'
import { createTextFromBrowserFile, createViewerFromBrowserFile } from './media.ts'
import { importOfficeFile, runWithOpenHint } from './open-disk.ts'
import { KIND_LABEL, TEXT_FORMATS, type FileKind, type OfficeFile } from './types.ts'

type HomeHost = {
  onOpen: (file: OfficeFile) => void | Promise<void>
  onDelete: (id: string) => void
}

const TEXT_ACCEPT = TEXT_FORMATS.map((ext) => `.${ext}`).join(',') + ',text/plain,text/markdown,application/json,application/xml,text/csv'
const OFFICE_ACCEPT = '.docx,.xlsx,.pptx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation'

const symbols = {
  writer: 'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h4',
  sheet: 'M3 4h18v16H3z M3 9h18 M3 14h18 M10 9v11',
  slides: 'M3 4h18v13H3z M12 17v4 M8 21h8 M10 8l5 2.5-5 2.5z',
  pdf: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 17q7-11 3-8t5 7q-2-4-8 1z',
  image: 'M3 4h18v16H3z M3 17l5-5 3 3 5-6 5 6 M8 8h.5',
  text: 'M4 7V4h16v3 M12 4v16 M8 20h8',
  office: 'M2 6h8l2 2h10l-3 12H3z M3 12h17',
}

function icon(kind: keyof typeof symbols): string {
  return `<svg class="phone-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[kind]}"/></svg>`
}

export async function renderHome(root: HTMLElement, host: HomeHost): Promise<void> {
  const files = await listFiles()
  const desktop = isDesktopApp()
  const storage = desktop ? await desktopStorageDir() : null
  root.innerHTML = `
    <div class="home">
      <header class="home-hero">
        <div class="brand-lockup">
          <span class="brand-mark">简</span>
          <div>
            <h1>青简</h1>
            <p class="intro">${desktop ? '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台电脑上，关闭后再打开仍在。也可双击 .docx、.xlsx、.pptx、.pdf、图片、文本或 .qj 文件打开。' : isAndroidApp() ? '文件自动保存在本机应用内。导出副本可保存到其他位置。' : '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台浏览器里，刷新后仍在。'}</p>
            <p class="phone-storage">${isAndroidApp() ? '自动保存在本机应用内' : desktop ? '自动保存在本机' : '自动保存在此浏览器'}</p>
            ${storage ? `<p class="storage-path">本机目录：${storage}</p>` : ''}
          </div>
        </div>
      </header>
      <section class="create-row">
        <button class="create-card writer" data-new="writer">
          ${icon('writer')}
          <strong>新建文档</strong>
          <span>标题、正文、列表、表格与图片</span>
        </button>
        <button class="create-card sheet" data-new="sheet">
          ${icon('sheet')}
          <strong>新建表格</strong>
          <span>单元格、格式与常用公式</span>
        </button>
        <button class="create-card slides" data-new="slides">
          ${icon('slides')}
          <strong>新建演示</strong>
          <span>幻灯片、文本框、形状与放映</span>
        </button>
      </section>
      <section class="open-row">
        <button class="create-card pdf" data-open="pdf">
          ${icon('pdf')}
          <strong>打开 PDF</strong>
          <span>向下滚动查看，可缩放</span>
        </button>
        <button class="create-card image" data-open="image">
          ${icon('image')}
          <strong>打开图片</strong>
          <span>PNG、JPG、GIF、WebP、BMP</span>
        </button>
        <button class="create-card text" data-open="text">
          ${icon('text')}
          <strong>打开文本</strong>
          <span>MD、TXT、LOG、CSV、JSON 等</span>
        </button>
      </section>
      <button class="open-office" data-open="office">
        ${icon('office')} 打开 Office 文件 <span>DOCX · XLSX · PPTX</span>
      </button>
      ${desktop ? `
      <section class="default-assoc">
        <button class="set-default-assoc" data-set-default type="button">
          <strong>设为默认打开方式</strong>
          <span>注册青简支持的全部格式，并在 Windows 允许时设为默认打开</span>
        </button>
        <p class="assoc-result" data-assoc-result hidden></p>
      </section>` : ''}
      <section class="recent">
        <div class="recent-head">
          <h2>最近文件</h2>
          <span>${files.length} 个</span>
        </div>
        <div class="file-list" data-list></div>
      </section>
    </div>
  `

  const list = root.querySelector<HTMLElement>('[data-list]')!
  const emptyList = '<p class="empty">还没有文件。新建或打开文件后，就能在这里继续编辑或查看。</p>'
  if (!files.length) list.innerHTML = emptyList
  else {
    const count = root.querySelector('.recent-head span')!
    for (const file of files) {
      const row = document.createElement('article')
      row.className = 'file-row'
      row.innerHTML = `
        <button class="file-open">
          <span class="kind ${file.kind}">${KIND_LABEL[file.kind]}</span>
          <span class="file-title"></span>
          <span class="file-time">${formatTime(file.updatedAt)}</span>
        </button>
        <button class="ghost danger" data-del="${file.id}">删除</button>
      `
      row.querySelector('.file-title')!.textContent = file.title
      row.querySelector('.file-open')!.addEventListener('click', () => {
        void openHomeFile(file.title, () => host.onOpen(file))
      })
      row.querySelector('[data-del]')!.addEventListener('click', async (ev) => {
        ev.stopPropagation()
        if (!confirm(`删除「${file.title}」？此操作不能撤销。`)) return
        await deleteFile(file.id)
        host.onDelete(file.id)
        row.remove()
        count.textContent = `${list.childElementCount} 个`
        if (!list.childElementCount) list.innerHTML = emptyList
      })
      list.append(row)
    }
  }

  root.querySelector('.create-row')!.addEventListener('click', async (ev) => {
    const kind = (ev.target as HTMLElement).closest('button')?.getAttribute('data-new') as FileKind | null
    if (kind !== 'writer' && kind !== 'sheet' && kind !== 'slides') return
    const file = await createFile(kind)
    host.onOpen(file)
  })

  async function openHomeFile(name: string, work: () => void | Promise<void>): Promise<void> {
    if (!isAndroidApp()) {
      await work()
      return
    }
    await runWithOpenHint(name, async (setDetail) => {
      setDetail(`正在加载「${name}」…`)
      await work()
    })
  }

  async function openPickedFile(picked: File, load: () => Promise<OfficeFile>): Promise<void> {
    if (!isAndroidApp()) {
      host.onOpen(await load())
      return
    }
    await runWithOpenHint(picked.name, async (setDetail) => {
      setDetail(`正在读取「${picked.name}」…`)
      const file = await load()
      setDetail(`正在加载「${picked.name}」…`)
      await host.onOpen(file)
    })
  }

  const setDefault = root.querySelector<HTMLButtonElement>('[data-set-default]')
  const assocResult = root.querySelector<HTMLElement>('[data-assoc-result]')
  setDefault?.addEventListener('click', async () => {
    if (!assocResult) return
    setDefault.disabled = true
    assocResult.hidden = false
    assocResult.textContent = '正在注册文件关联…'
    try {
      const result = await desktopInvoke<{
        becameDefault: string[]
        needsConfirmation: string[]
        openedSettings: boolean
        message: string
      }>('set_default_associations')
      assocResult.textContent = result.message
    } catch (err) {
      assocResult.textContent = err instanceof Error ? err.message : '无法设置默认打开方式'
    } finally {
      setDefault.disabled = false
    }
  })

  root.querySelector('[data-open="office"]')!.addEventListener('click', async () => {
    const picked = await pickFile(OFFICE_ACCEPT)
    if (!picked) return
    try {
      await openPickedFile(picked, async () => importOfficeFile(picked.name, await picked.arrayBuffer()))
    } catch (err) {
      console.error(err)
      alert('无法打开文件，请选择有效的 DOCX、XLSX 或 PPTX 文件。')
    }
  })

  root.querySelector('.open-row')!.addEventListener('click', async (ev) => {
    const kind = (ev.target as HTMLElement).closest('button')?.getAttribute('data-open')
    if (kind !== 'pdf' && kind !== 'image' && kind !== 'text') return
    const accept = kind === 'pdf'
      ? '.pdf,application/pdf'
      : kind === 'image'
        ? '.png,.jpg,.jpeg,.gif,.webp,.bmp,image/png,image/jpeg,image/gif,image/webp,image/bmp'
        : TEXT_ACCEPT
    const picked = await pickFile(accept)
    if (!picked) return
    try {
      await openPickedFile(picked, () => kind === 'text' ? createTextFromBrowserFile(picked) : createViewerFromBrowserFile(picked))
    } catch (err) {
      alert(err instanceof Error ? err.message : '无法打开文件')
    }
  })
}
