import { createFile, deleteFile, desktopStorageDir, listFiles } from './db.ts'
import { desktopInvoke, isAndroidApp, isDesktopApp } from './desktop.ts'
import { formatTime, pickFile } from './ids.ts'
import {
  bindChromeControls,
  chromeControlsHtml,
  formatAssocResult,
  kindLabel,
  localizeError,
  t,
  type Lang,
} from './i18n.ts'
import { createTextFromBrowserFile, createViewerFromBrowserFile } from './media.ts'
import { importOfficeFile, runWithOpenHint } from './open-disk.ts'
import { TEXT_FORMATS, type FileKind, type OfficeFile } from './types.ts'

type HomeHost = {
  onOpen: (file: OfficeFile) => void | Promise<void>
  onDelete: (id: string) => void
  onAbout: () => void
  onLang: (lang: Lang) => void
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
  const intro = desktop ? t('home.intro.desktop') : isAndroidApp() ? t('home.intro.android') : t('home.intro.web')
  const storageHint = isAndroidApp() ? t('home.storage.android') : desktop ? t('home.storage.desktop') : t('home.storage.web')
  root.innerHTML = `
    <div class="home">
      <header class="home-hero">
        <div class="brand-lockup">
          <span class="brand-mark">${t('app.name').slice(0, 1)}</span>
          <div>
            <h1>${t('app.name')}</h1>
            <p class="intro">${intro}</p>
            <p class="phone-storage">${storageHint}</p>
            ${storage ? `<p class="storage-path">${t('home.storagePath', { path: storage })}</p>` : ''}
          </div>
        </div>
        ${chromeControlsHtml()}
      </header>
      <section class="create-row">
        <button class="create-card writer" data-new="writer">
          ${icon('writer')}
          <strong>${t('home.newWriter')}</strong>
          <span>${t('home.newWriterHint')}</span>
        </button>
        <button class="create-card sheet" data-new="sheet">
          ${icon('sheet')}
          <strong>${t('home.newSheet')}</strong>
          <span>${t('home.newSheetHint')}</span>
        </button>
        <button class="create-card slides" data-new="slides">
          ${icon('slides')}
          <strong>${t('home.newSlides')}</strong>
          <span>${t('home.newSlidesHint')}</span>
        </button>
      </section>
      <section class="open-row">
        <button class="create-card pdf" data-open="pdf">
          ${icon('pdf')}
          <strong>${t('home.openPdf')}</strong>
          <span>${t('home.openPdfHint')}</span>
        </button>
        <button class="create-card image" data-open="image">
          ${icon('image')}
          <strong>${t('home.openImage')}</strong>
          <span>${t('home.openImageHint')}</span>
        </button>
        <button class="create-card text" data-open="text">
          ${icon('text')}
          <strong>${t('home.openText')}</strong>
          <span>${t('home.openTextHint')}</span>
        </button>
      </section>
      <button class="open-office" data-open="office">
        ${icon('office')} ${t('home.openOffice')} <span>DOCX · XLSX · PPTX</span>
      </button>
      ${desktop ? `
      <section class="default-assoc">
        <button class="set-default-assoc" data-set-default type="button">
          <strong>${t('home.setDefault')}</strong>
          <span>${t('home.setDefaultHint')}</span>
        </button>
        <p class="assoc-result" data-assoc-result hidden></p>
      </section>` : ''}
      <section class="recent">
        <div class="recent-head">
          <h2>${t('home.recent')}</h2>
          <span>${t('home.fileCount', { count: files.length })}</span>
        </div>
        <div class="file-list" data-list></div>
      </section>
    </div>
  `

  bindChromeControls(root, { onAbout: host.onAbout, onLang: host.onLang })

  const list = root.querySelector<HTMLElement>('[data-list]')!
  const emptyList = `<p class="empty">${t('home.empty')}</p>`
  if (!files.length) list.innerHTML = emptyList
  else {
    const count = root.querySelector('.recent-head span')!
    for (const file of files) {
      const row = document.createElement('article')
      row.className = 'file-row'
      row.innerHTML = `
        <button class="file-open">
          <span class="kind ${file.kind}">${kindLabel(file.kind)}</span>
          <span class="file-title"></span>
          <span class="file-time">${formatTime(file.updatedAt)}</span>
        </button>
        <button class="ghost danger" data-del="${file.id}">${t('home.delete')}</button>
      `
      row.querySelector('.file-title')!.textContent = file.title
      row.querySelector('.file-open')!.addEventListener('click', () => {
        void openHomeFile(file.title, () => host.onOpen(file))
      })
      row.querySelector('[data-del]')!.addEventListener('click', async (ev) => {
        ev.stopPropagation()
        if (!confirm(t('home.deleteConfirm', { title: file.title }))) return
        await deleteFile(file.id)
        host.onDelete(file.id)
        row.remove()
        count.textContent = t('home.fileCount', { count: list.childElementCount })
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
      setDetail(t('open.loading', { name }))
      await work()
    })
  }

  async function openPickedFile(picked: File, load: () => Promise<OfficeFile>): Promise<void> {
    if (!isAndroidApp()) {
      host.onOpen(await load())
      return
    }
    await runWithOpenHint(picked.name, async (setDetail) => {
      setDetail(t('open.reading', { name: picked.name }))
      const file = await load()
      setDetail(t('open.loading', { name: picked.name }))
      await host.onOpen(file)
    })
  }

  const setDefault = root.querySelector<HTMLButtonElement>('[data-set-default]')
  const assocResult = root.querySelector<HTMLElement>('[data-assoc-result]')
  setDefault?.addEventListener('click', async () => {
    if (!assocResult) return
    setDefault.disabled = true
    assocResult.hidden = false
    assocResult.textContent = t('home.assocWorking')
    try {
      const result = await desktopInvoke<{
        becameDefault: string[]
        needsConfirmation: string[]
        openedSettings: boolean
        message: string
      }>('set_default_associations')
      assocResult.textContent = formatAssocResult(result)
    } catch (err) {
      assocResult.textContent = err instanceof Error ? localizeError(err.message) : t('home.assocFailed')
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
      alert(t('home.openOfficeFailed'))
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
      alert(err instanceof Error ? localizeError(err.message) : t('home.openFailed'))
    }
  })
}
