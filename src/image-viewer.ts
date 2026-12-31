import type { OfficeFile } from './types.ts'

type ViewerHost = {
  file: OfficeFile
  onBack: () => void
}

export function renderImage(root: HTMLElement, host: ViewerHost): () => void {
  const file = host.file
  root.innerHTML = `
    <div class="editor-shell viewer-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">返回</button>
        <strong class="viewer-title"></strong>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <span class="viewer-note">仅查看，不能编辑图片</span>
      </header>
      <div class="toolbar">
        <button data-act="zoom-out">缩小</button>
        <button data-act="zoom-in">放大</button>
        <button data-act="fit">适应窗口</button>
        <button data-act="actual">实际大小</button>
        <span class="page-label" data-zoom>100%</span>
      </div>
      <div class="viewer-stage image-stage" data-stage>
        <p class="empty" data-status>正在打开图片…</p>
        <img data-image alt="" hidden />
      </div>
    </div>
  `

  root.querySelector('.viewer-title')!.textContent = file.title
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = file.sourcePath ? `来源：${file.sourcePath}` : ''

  const image = root.querySelector<HTMLImageElement>('[data-image]')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const zoomLabel = root.querySelector<HTMLElement>('[data-zoom]')!
  const stage = root.querySelector<HTMLElement>('[data-stage]')!

  let scale = 1
  let fit = true

  const apply = () => {
    if (!image.naturalWidth) return
    if (fit) {
      const style = getComputedStyle(stage)
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
      const maxW = Math.max(1, stage.clientWidth - padX)
      const maxH = Math.max(1, stage.clientHeight - padY)
      scale = Math.min(1, maxW / image.naturalWidth, maxH / image.naturalHeight)
      if (image.naturalWidth < 480 && image.naturalHeight < 480) {
        scale = Math.min(2, Math.max(scale, Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight, 1.6)))
      }
    }
    image.style.width = `${Math.round(image.naturalWidth * scale)}px`
    image.style.height = `${Math.round(image.naturalHeight * scale)}px`
    image.style.maxWidth = fit ? '100%' : 'none'
    zoomLabel.textContent = `${Math.round(scale * 100)}%`
  }

  const dataUrl = file.viewer?.dataUrl
  if (!dataUrl) {
    status.textContent = '找不到图片内容'
  } else {
    image.onload = () => {
      status.hidden = true
      image.hidden = false
      fit = true
      apply()
      requestAnimationFrame(() => {
        if (fit) apply()
      })
    }
    image.onerror = () => {
      status.hidden = false
      status.textContent = '无法打开这张图片'
      image.hidden = true
    }
    image.src = dataUrl
  }

  root.querySelector('[data-act="back"]')!.addEventListener('click', () => host.onBack())
  root.querySelector('[data-act="zoom-out"]')!.addEventListener('click', () => {
    fit = false
    scale = Math.max(0.1, scale - 0.15)
    apply()
  })
  root.querySelector('[data-act="zoom-in"]')!.addEventListener('click', () => {
    fit = false
    scale = Math.min(6, scale + 0.15)
    apply()
  })
  root.querySelector('[data-act="fit"]')!.addEventListener('click', () => {
    fit = true
    apply()
  })
  root.querySelector('[data-act="actual"]')!.addEventListener('click', () => {
    fit = false
    scale = 1
    apply()
  })

  const onResize = () => {
    if (fit) apply()
  }
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}
