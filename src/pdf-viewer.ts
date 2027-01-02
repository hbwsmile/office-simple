import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import type { ReadingPosition } from './document-tabs.ts'
import { t } from './i18n.ts'
import { dataUrlToBytes } from './media.ts'
import { createOutline } from './outline.ts'
import type { OfficeFile } from './types.ts'

type ViewerHost = {
  file: OfficeFile
  onBack: () => void
}

export function renderPdf(root: HTMLElement, host: ViewerHost, position: ReadingPosition = {}): () => void {
  const file = host.file
  root.innerHTML = `
    <div class="editor-shell viewer-shell">
      <header class="topbar" data-readonly="${t('viewer.readOnly')}">
        <button class="ghost" data-act="back">${t('editor.back')}</button>
        <strong class="viewer-title"></strong>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <span class="viewer-note">${t('viewer.pdfNote')}</span>
      </header>
      <div class="toolbar">
        <span class="page-label" data-page>${t('viewer.pageCount', { count: 0 })}</span>
        <span class="sep"></span>
        <button data-act="zoom-out">${t('viewer.zoomOut')}</button>
        <button data-act="zoom-in">${t('viewer.zoomIn')}</button>
        <button data-act="fit">${t('viewer.fitWidth')}</button>
      </div>
      <div class="viewer-stage pdf-stage" data-stage>
        <p class="empty" data-status>${t('viewer.openingPdf')}</p>
        <div class="pdf-pages" data-pages hidden></div>
      </div>
    </div>
  `

  root.querySelector('.viewer-title')!.textContent = file.title
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = file.sourcePath ? t('viewer.source', { path: file.sourcePath }) : ''

  const pages = root.querySelector<HTMLElement>('[data-pages]')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const pageLabel = root.querySelector<HTMLElement>('[data-page]')!
  const stage = root.querySelector<HTMLElement>('[data-stage]')!
  const outline = createOutline(root, stage, position)
  outline.hint(t('viewer.readingBookmarks'))

  let pdf: PDFDocumentProxy | null = null
  let loading: PDFDocumentLoadingTask | null = null
  let scale = position.scale ?? 1
  let fitWidth = position.scale === undefined
  let renderGen = 0
  let observer: IntersectionObserver | undefined
  const tasks = new Map<HTMLCanvasElement, RenderTask>()
  let closed = false
  let jumpId = 0
  let outlineHint = ''

  type Bookmarks = Awaited<ReturnType<PDFDocumentProxy['getOutline']>>
  const jumpTo = async (doc: PDFDocumentProxy, target: string | unknown[]) => {
    const id = ++jumpId
    try {
      const dest = typeof target === 'string' ? await doc.getDestination(target) : target
      if (!dest) throw new Error(t('viewer.bookmarkMissing'))
      const [ref, mode, x, y] = dest
      const index = typeof ref === 'number' ? ref : await doc.getPageIndex(ref)
      const page = await doc.getPage(index + 1)
      if (closed || id !== jumpId) return false
      const canvas = pages.children[index]
      if (!canvas) throw new Error(t('viewer.pageMissing'))
      // Convert PDF coordinates (origin usually bottom-left) to the displayed
      // page, including rotation and crop. Keep the user's current zoom.
      const view = page.getViewport({ scale: 1 })
      const kind = mode?.name
      const left = kind === 'XYZ' || kind === 'FitR' || kind === 'FitV' || kind === 'FitBV' ? x : null
      const top = kind === 'XYZ' ? y : kind === 'FitR' ? dest[5] : kind === 'FitH' || kind === 'FitBH' ? x : null
      const [px, py] = view.convertToViewportPoint(left ?? page.view[0], top ?? page.view[3])
      const box = canvas.getBoundingClientRect()
      const bounds = stage.getBoundingClientRect()
      const dx = left == null && top == null ? 0 : px * box.width / view.width
      const dy = left == null && top == null ? 0 : py * box.height / view.height
      stage.scrollBy(box.left - bounds.left + dx - 12, box.top - bounds.top + dy - 12)
      outline.hint(outlineHint)
      return true
    } catch {
      if (!closed && id === jumpId) outline.hint(t('viewer.bookmarkJumpFailed'))
      return false
    }
  }

  const loadOutline = async (doc: PDFDocumentProxy) => {
    const form = document.createElement('form')
    form.className = 'outline-page'
    form.innerHTML = `<input aria-label="${t('outline.page')}" type="number" inputmode="numeric" required min="1" max="${doc.numPages}"
      placeholder="${t('outline.page')}"><span>${t('outline.pages', { count: doc.numPages })}</span><button class="ghost">${t('outline.jump')}</button>`
    outline.list.before(form)
    form.onsubmit = async event => {
      event.preventDefault()
      const number = form.querySelector('input')!.valueAsNumber
      if (await jumpTo(doc, [number - 1])) outline.selected()
    }
    try {
      const bookmarks = await doc.getOutline()
      if (closed) return
      const append = (items: Bookmarks, depth: number) => {
        for (const item of items) {
          const dest = item.dest
          outline.add(item.title.trim() || t('viewer.untitledBookmark'), depth, dest ? () => jumpTo(doc, dest) : undefined)
          if (item.items?.length) append(item.items, depth + 1)
        }
      }
      if (bookmarks?.length) append(bookmarks, 0)
      outlineHint = bookmarks?.length ? '' : t('viewer.noBookmarks')
    } catch {
      outlineHint = t('viewer.bookmarksFailed')
    }
    if (!closed) outline.hint(outlineHint)
  }

  const cancelRendering = () => {
    observer?.disconnect()
    for (const task of tasks.values()) task.cancel()
    tasks.clear()
  }

  const setStatus = (text: string) => {
    outline.hint(text)
    status.hidden = false
    status.textContent = text
    pages.hidden = true
  }

  const stageContentWidth = () => {
    const style = getComputedStyle(stage)
    const pad = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    return Math.max(1, stage.clientWidth - pad)
  }

  const widestPage = async () => {
    if (!pdf) return 1
    let widest = 1
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum)
      widest = Math.max(widest, page.getViewport({ scale: 1 }).width)
    }
    return widest
  }

  const usedScale = async () => {
    if (!pdf) return scale
    if (!fitWidth) return scale
    return stageContentWidth() / (await widestPage())
  }

  const draw = async () => {
    if (!pdf || closed) return
    const gen = ++renderGen
    cancelRendering()
    const nextScale = await usedScale()
    if (gen !== renderGen || closed || !pdf) return
    scale = nextScale
    const doc = pdf
    const prepared = await Promise.all(
      Array.from({ length: doc.numPages }, async (_, index) => {
        const page = await doc.getPage(index + 1)
        return { page, viewport: page.getViewport({ scale }) }
      }),
    )
    if (gen !== renderGen || closed) return
    const firstDraw = !pages.childElementCount
    const scrollRatio = firstDraw ? position.top ?? 0 : stage.scrollTop / Math.max(1, stage.scrollHeight)
    pages.replaceChildren()
    // Reserve the full scroll range, but only keep nearby pages in GPU memory.
    observer = new IntersectionObserver(entries => {
      if (closed || gen !== renderGen) return
      for (const entry of entries) {
        const canvas = entry.target as HTMLCanvasElement
        if (!entry.isIntersecting) {
          tasks.get(canvas)?.cancel()
          tasks.delete(canvas)
          canvas.width = canvas.height = 0
          continue
        }
        const { page, viewport } = prepared[Number(canvas.dataset.index)]
        const outputScale = Math.min(window.devicePixelRatio || 1, Math.sqrt(8_000_000 / (viewport.width * viewport.height)))
        canvas.width = Math.floor(viewport.width * outputScale)
        canvas.height = Math.floor(viewport.height * outputScale)
        // pdf.js applies this transform; scaling the context too would clip at DPR².
        const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined
        const task = page.render({ canvas, viewport, transform })
        tasks.set(canvas, task)
        void task.promise.catch(err => {
          if (tasks.get(canvas) === task && err.name !== 'RenderingCancelledException') setStatus(t('viewer.pageFailed'))
        })
      }
    }, { root: stage, rootMargin: '75% 0px' })
    prepared.forEach(({ viewport }, index) => {
      const canvas = document.createElement('canvas')
      canvas.dataset.index = String(index)
      canvas.width = canvas.height = 0
      canvas.style.width = `${Math.floor(viewport.width)}px`
      canvas.style.height = `${Math.floor(viewport.height)}px`
      pages.append(canvas)
      observer!.observe(canvas)
    })
    status.hidden = true
    pages.hidden = false
    pageLabel.textContent = t('viewer.pageCount', { count: doc.numPages })
    stage.scrollTop = scrollRatio * stage.scrollHeight
    if (firstDraw) {
      stage.scrollLeft = position.left ?? 0
      void loadOutline(doc)
    }
    if (fitWidth && !closed && gen === renderGen) {
      const fitted = await usedScale()
      if (Math.abs(fitted - scale) > 0.005) {
        redraw()
      }
    }
  }

  const redraw = () => {
    void draw().catch(() => {
      if (!closed) setStatus(t('viewer.pageFailed'))
    })
  }

  const load = async () => {
    const dataUrl = file.viewer?.dataUrl
    if (!dataUrl) {
      setStatus(t('viewer.pdfMissing'))
      return
    }
    try {
      const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs')
      if (closed) return
      GlobalWorkerOptions.workerSrc = workerUrl
      loading = getDocument({ data: dataUrlToBytes(dataUrl) })
      pdf = await loading.promise
      if (closed) {
        await loading.destroy()
        return
      }
      await draw()
    } catch (err) {
      if (closed) return
      console.error(err)
      setStatus(t('viewer.pdfFailed'))
    }
  }

  root.querySelector('[data-act="back"]')!.addEventListener('click', () => host.onBack())
  root.querySelector('[data-act="zoom-out"]')!.addEventListener('click', () => {
    fitWidth = false
    scale = Math.max(0.05, scale / 1.25)
    redraw()
  })
  root.querySelector('[data-act="zoom-in"]')!.addEventListener('click', () => {
    fitWidth = false
    scale = Math.min(5, scale * 1.25)
    redraw()
  })
  root.querySelector('[data-act="fit"]')!.addEventListener('click', () => {
    fitWidth = true
    redraw()
  })

  let lastWidth = stage.clientWidth
  const resize = new ResizeObserver(() => {
    // The soft keyboard changes height while entering a page number. Only
    // refit when toggling the sidebar or resizing changes the available width.
    if (stage.clientWidth === lastWidth) return
    lastWidth = stage.clientWidth
    if (fitWidth) redraw()
  })
  resize.observe(stage)

  void load()

  return () => {
    closed = true
    renderGen += 1
    if (pages.childElementCount) {
      position.top = stage.scrollTop / Math.max(1, stage.scrollHeight)
      position.left = stage.scrollLeft
      position.scale = fitWidth ? undefined : scale
    }
    resize.disconnect()
    outline.dispose()
    cancelRendering()
    void loading?.destroy()
  }
}
