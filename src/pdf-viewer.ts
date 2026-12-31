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
        <button data-act="prev">上一页</button>
        <span class="page-label" data-page>第 1 / 1 页</span>
        <button data-act="next">下一页</button>
        <span class="sep"></span>
        <button data-act="zoom-out">缩小</button>
        <button data-act="zoom-in">放大</button>
        <button data-act="fit">适应宽度</button>
      </div>
      <div class="viewer-stage" data-stage>
        <p class="empty" data-status>正在打开 PDF…</p>
        <canvas data-canvas hidden></canvas>
      </div>
    </div>
  `

  root.querySelector('.viewer-title')!.textContent = file.title
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = file.sourcePath ? `来源：${file.sourcePath}` : ''

  const canvas = root.querySelector<HTMLCanvasElement>('[data-canvas]')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const pageLabel = root.querySelector<HTMLElement>('[data-page]')!
  const stage = root.querySelector<HTMLElement>('[data-stage]')!

  let pdf: PDFDocumentProxy | null = null
  let loading: PDFDocumentLoadingTask | null = null
  let pageNum = 1
  let scale = 1
  let fitWidth = true
  let renderTask: RenderTask | null = null
  let closed = false

  const setStatus = (text: string) => {
    status.hidden = false
    status.textContent = text
    canvas.hidden = true
  }

  const currentScale = async () => {
    if (!pdf) return scale
    const page = await pdf.getPage(pageNum)
    const base = page.getViewport({ scale: 1 })
    if (!fitWidth) return scale
    const width = Math.max(320, stage.clientWidth - 48)
    return Math.min(2.4, Math.max(0.6, width / base.width))
  }

  const draw = async () => {
    if (!pdf || closed) return
    renderTask?.cancel()
    const page = await pdf.getPage(pageNum)
    const usedScale = await currentScale()
    scale = usedScale
    const viewport = page.getViewport({ scale: usedScale })
    const outputScale = window.devicePixelRatio || 1
    canvas.width = Math.floor(viewport.width * outputScale)
    canvas.height = Math.floor(viewport.height * outputScale)
    canvas.style.width = `${Math.floor(viewport.width)}px`
    canvas.style.height = `${Math.floor(viewport.height)}px`
    const context = canvas.getContext('2d')
    if (!context) {
      setStatus('无法绘制这一页')
      return
    }
    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined
    renderTask = page.render({ canvas, viewport, transform })
    try {
      await renderTask.promise
    } catch (err) {
      if (closed) return
      if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') return
      setStatus('无法显示这一页')
      return
    }
    status.hidden = true
    canvas.hidden = false
    pageLabel.textContent = `第 ${pageNum} / ${pdf.numPages} 页`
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
      pageNum = 1
      await draw()
    } catch (err) {
      console.error(err)
      setStatus('无法打开这个 PDF')
    }
  }

  root.querySelector('[data-act="back"]')!.addEventListener('click', () => host.onBack())
  root.querySelector('[data-act="prev"]')!.addEventListener('click', () => {
    if (!pdf || pageNum <= 1) return
    pageNum -= 1
    void draw()
  })
  root.querySelector('[data-act="next"]')!.addEventListener('click', () => {
    if (!pdf || pageNum >= pdf.numPages) return
    pageNum += 1
    void draw()
  })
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

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') {
      if (pdf && pageNum > 1) {
        pageNum -= 1
        void draw()
      }
    }
    if (ev.key === 'ArrowRight' || ev.key === 'PageDown') {
      if (pdf && pageNum < pdf.numPages) {
        pageNum += 1
        void draw()
      }
    }
  }
  window.addEventListener('keydown', onKey)
  void load()

  return () => {
    closed = true
    window.removeEventListener('keydown', onKey)
    renderTask?.cancel()
    void loading?.destroy()
  }
}
