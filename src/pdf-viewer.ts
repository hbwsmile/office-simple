import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { dataUrlToBytes } from './media.ts'
import type { OfficeFile } from './types.ts'

GlobalWorkerOptions.workerSrc = workerUrl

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
  const tasks: RenderTask[] = []
  let closed = false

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
    for (const task of tasks) task.cancel()
    tasks.length = 0
    const nextScale = await usedScale()
    if (gen !== renderGen || closed || !pdf) return
    scale = nextScale
    const outputScale = window.devicePixelRatio || 1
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
    const jobs = prepared.map(({ page, viewport }) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width * outputScale)
      canvas.height = Math.floor(viewport.height * outputScale)
      canvas.style.width = `${Math.floor(viewport.width)}px`
      canvas.style.height = `${Math.floor(viewport.height)}px`
      const context = canvas.getContext('2d')
      if (context) {
        context.setTransform(1, 0, 0, 1, 0, 0)
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
      }
      pages.append(canvas)
      // pdf.js applies this transform itself. Do not also scale the canvas context,
      // or high-DPI screens paint the page at DPR² and clip the right edge.
      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined
      const task = page.render({ canvas, viewport, transform })
      tasks.push(task)
      return task.promise
    })
    status.hidden = true
    pages.hidden = false
    pageLabel.textContent = `共 ${doc.numPages} 页`
    stage.scrollTop = scrollRatio * stage.scrollHeight
    try {
      await Promise.all(jobs)
    } catch (err) {
      if (closed || gen !== renderGen) return
      if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') return
      setStatus('无法显示页面')
      return
    }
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
    scale = Math.max(0.4, scale - 0.15)
    void draw()
  })
  root.querySelector('[data-act="zoom-in"]')!.addEventListener('click', () => {
    fitWidth = false
    scale = Math.min(3, scale + 0.15)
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
    for (const task of tasks) task.cancel()
    void loading?.destroy()
  }
}
