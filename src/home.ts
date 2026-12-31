import { createFile, deleteFile, desktopStorageDir, listFiles } from './db.ts'
import { isDesktopApp } from './desktop.ts'
import { formatTime, pickFile } from './ids.ts'
import { createTextFromBrowserFile, createViewerFromBrowserFile } from './media.ts'
import { KIND_LABEL, TEXT_FORMATS, type FileKind, type OfficeFile } from './types.ts'

type HomeHost = {
  onOpen: (file: OfficeFile) => void
}

const TEXT_ACCEPT = TEXT_FORMATS.map((ext) => `.${ext}`).join(',') + ',text/plain,text/markdown,application/json,application/xml,text/csv'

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
            <p>${desktop ? '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台电脑上，关闭后再打开仍在。也可双击 .docx、.xlsx、.pptx、.pdf、图片、文本或 .qj 文件打开。' : '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台浏览器里，刷新后仍在。'}</p>
            ${storage ? `<p class="storage-path">本机目录：${storage}</p>` : ''}
          </div>
        </div>
      </header>
      <section class="create-row">
        <button class="create-card writer" data-new="writer">
          <strong>新建文档</strong>
          <span>标题、正文、列表、表格与图片</span>
        </button>
        <button class="create-card sheet" data-new="sheet">
          <strong>新建表格</strong>
          <span>单元格、格式与常用公式</span>
        </button>
        <button class="create-card slides" data-new="slides">
          <strong>新建演示</strong>
          <span>幻灯片、文本框、形状与放映</span>
        </button>
      </section>
      <section class="open-row">
        <button class="create-card pdf" data-open="pdf">
          <strong>打开 PDF</strong>
          <span>按页查看，可翻页和缩放</span>
        </button>
        <button class="create-card image" data-open="image">
          <strong>打开图片</strong>
          <span>PNG、JPG、GIF、WebP、BMP</span>
        </button>
        <button class="create-card text" data-open="text">
          <strong>打开文本</strong>
          <span>MD、TXT、LOG、CSV、JSON 等</span>
        </button>
      </section>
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
  if (!files.length) {
    list.innerHTML = '<p class="empty">还没有文件。从上方新建一份，或打开 PDF、图片或文本，也可稍后从编辑器导入 Office 文件。</p>'
  } else {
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
      row.querySelector('.file-open')!.addEventListener('click', () => host.onOpen(file))
      row.querySelector('[data-del]')!.addEventListener('click', async (ev) => {
        ev.stopPropagation()
        if (!confirm(`删除「${file.title}」？此操作不能撤销。`)) return
        await deleteFile(file.id)
        await renderHome(root, host)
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
      host.onOpen(kind === 'text' ? await createTextFromBrowserFile(picked) : await createViewerFromBrowserFile(picked))
    } catch (err) {
      alert(err instanceof Error ? err.message : '无法打开文件')
    }
  })
}
