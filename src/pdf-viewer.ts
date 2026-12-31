import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { dataUrlToBytes } from './media.ts'
import type { OfficeFile } from './types.ts'

type ViewerHost = {
  file: OfficeFile
  onBack: () => void
}

export function renderPdf(root: HTMLElement, host: ViewerHost): () => void {
  const file = host.file
  root.innerHTML = `
    <div class="editor-shell viewer-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">返回</button>
        <strong class="viewer-title"></strong>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <span class="viewer-note">仅查看，不能编辑 PDF</span>
      </header>
      <div class="toolbar">
        <span class="page-label" data-page>共 0 页</span>
        <span class="sep"></span>
        <button data-act="zoom-out">缩小</button>
        <button data-act="zoom-in">放大</button>
        <button data-act="fit">适应宽度</button>
      </div>
      <div class="viewer-stage pdf-stage" data-stage>
        <p class="empty" data-status>正在打开 PDF…</p>
        <div class="pdf-pages" data-pages hidden></div>
      </div>
    </div>
  `

  root.querySelector('.viewer-title')!.textContent = file.title
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = file.sourcePath ? `来源：${file.sourcePath}` : ''

  const pages = root.querySelector<HTMLElement>('[data-pages]')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const pageLabel = root.querySelector<HTMLElement>('[data-page]')!
  const stage = root.querySelector<HTMLElement>('[data-stage]')!

  let pdf: PDFDocumentProxy | null = null
  let loading: PDFDocumentLoadingTask | null = null
  let scale = 1
  let fitWidth = true
  let renderGen = 0
  let observer: IntersectionObserver | undefined
  const tasks = new Map<HTMLCanvasElement, RenderTask>()
  let closed = false

  const cancelRendering = () => {
    observer?.disconnect()
    for (const task of tasks.values()) task.cancel()
    tasks.clear()
  }

  const setStatus = (text: string) => {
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
    const scrollRatio = stage.scrollHeight > 0 ? stage.scrollTop / stage.scrollHeight : 0
    const doc = pdf
    const prepared = await Promise.all(
      Array.from({ length: doc.numPages }, async (_, index) => {
        const page = await doc.getPage(index + 1)
        return { page, viewport: page.getViewport({ scale }) }
      }),
    )
    if (gen !== renderGen || closed) return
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
          if (tasks.get(canvas) === task && err.name !== 'RenderingCancelledException') setStatus('无法显示页面')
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
    pageLabel.textContent = `共 ${doc.numPages} 页`
    stage.scrollTop = scrollRatio * stage.scrollHeight
    if (fitWidth && !closed && gen === renderGen) {
      const fitted = await usedScale()
      if (Math.abs(fitted - scale) > 0.005) {
        void draw()
      }
    }
  }

  const load = async () => {
    const dataUrl = file.viewer?.dataUrl
    if (!dataUrl) {
      setStatus('找不到 PDF 内容')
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
      console.error(err)
      setStatus('无法打开这个 PDF')
    }
  }

  root.querySelector('[data-act="back"]')!.addEventListener('click', () => host.onBack())
  root.querySelector('[data-act="zoom-out"]')!.addEventListener('click', () => {
    fitWidth = false
    scale = Math.max(0.05, scale / 1.25)
    void draw()
  })
  root.querySelector('[data-act="zoom-in"]')!.addEventListener('click', () => {
    fitWidth = false
    scale = Math.min(5, scale * 1.25)
    void draw()
  })
  root.querySelector('[data-act="fit"]')!.addEventListener('click', () => {
    fitWidth = true
    void draw()
  })

  const onResize = () => {
    if (fitWidth) void draw()
  }
  window.addEventListener('resize', onResize)

  void load()

  return () => {
    closed = true
    renderGen += 1
    window.removeEventListener('resize', onResize)
    cancelRendering()
    void loading?.destroy()
  }
}
