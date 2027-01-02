import { t } from './i18n.ts'
import type { OfficeFile } from './types.ts'

type ViewerHost = {
  file: OfficeFile
  onBack: () => void
}

export function renderImage(root: HTMLElement, host: ViewerHost): () => void {
  const file = host.file
  root.innerHTML = `
    <div class="editor-shell viewer-shell">
      <header class="topbar" data-readonly="${t('viewer.readOnly')}">
        <button class="ghost" data-act="back">${t('editor.back')}</button>
        <strong class="viewer-title"></strong>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <span class="viewer-note">${t('viewer.imageNote')}</span>
      </header>
      <div class="toolbar">
        <button data-act="zoom-out">${t('viewer.zoomOut')}</button>
        <button data-act="zoom-in">${t('viewer.zoomIn')}</button>
        <button data-act="fit">${t('viewer.fitWindow')}</button>
        <button data-act="actual">${t('viewer.actualSize')}</button>
        <span class="page-label" data-zoom>100%</span>
      </div>
      <div class="viewer-stage image-stage" data-stage>
        <p class="empty" data-status>${t('viewer.openingImage')}</p>
        <img data-image alt="" draggable="false" hidden />
      </div>
    </div>
  `

  root.querySelector('.viewer-title')!.textContent = file.title
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = file.sourcePath ? t('viewer.source', { path: file.sourcePath }) : ''

  const image = root.querySelector<HTMLImageElement>('[data-image]')!
  const status = root.querySelector<HTMLElement>('[data-status]')!
  const zoomLabel = root.querySelector<HTMLElement>('[data-zoom]')!
  const stage = root.querySelector<HTMLElement>('[data-stage]')!

  let scale = 1
  let minScale = 0.1
  let fit = true
  let drag: { id: number; x: number; y: number; left?: number; top?: number } | undefined

  const apply = () => {
    if (!image.naturalWidth) return
    // Remove overflow before measuring: desktop scrollbars reduce the client area.
    image.style.maxWidth = fit ? '100%' : 'none'
    image.style.maxHeight = fit ? '100%' : 'none'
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
      // Very large photos can already be below 10% when fitted to a phone.
      minScale = Math.min(0.1, scale / 2)
    }
    image.style.width = `${Math.max(1, Math.round(image.naturalWidth * scale))}px`
    image.style.height = `${Math.max(1, Math.round(image.naturalHeight * scale))}px`
    zoomLabel.textContent = `${Math.round(scale * 100)}%`
  }

  const reset = (fitWindow: boolean) => {
    fit = fitWindow
    scale = 1
    image.style.margin = ''
    stage.scrollTo(0, 0)
    apply()
  }

  // Give the native scroller room to pan even when the image fits on one axis.
  // Measure both rectangles to account for auto margins and pixel rounding.
  const anchor = (nextScale = scale, cursor?: WheelEvent) => {
    const view = stage.getBoundingClientRect()
    const x = cursor?.clientX ?? view.left + stage.clientWidth / 2
    const y = cursor?.clientY ?? view.top + stage.clientHeight / 2
    const before = image.getBoundingClientRect()
    fit = false
    scale = nextScale
    image.style.margin = `${stage.clientHeight / 2}px ${stage.clientWidth / 2}px`
    apply()
    const after = image.getBoundingClientRect()
    stage.scrollBy(
      after.left + (x - before.left) * after.width / before.width - x,
      after.top + (y - before.top) * after.height / before.height - y,
    )
  }

  const zoom = (next: number, cursor?: WheelEvent) => {
    if (image.hidden) return
    const target = Math.min(6, Math.max(minScale, next))
    if (target === scale) return
    if (cursor || image.style.margin) return anchor(target, cursor)
    fit = false
    scale = target
    apply()
  }

  stage.addEventListener('wheel', event => {
    if (image.hidden || !event.deltaY) return
    event.preventDefault()
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : 40
    const delta = Math.max(-120, Math.min(120, event.deltaY * unit))
    zoom(scale * Math.exp(-delta / 600), event)
  }, { passive: false })

  image.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    event.preventDefault()
    image.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    stage.classList.add('dragging')
  })
  image.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId || !(event.buttons & 1)) return
    if (!image.style.margin) anchor()
    // Use the original offset after anchoring, not a rounded scroll delta
    // per event. Small mouse movements can be fractions of a CSS pixel.
    drag.left ??= stage.scrollLeft
    drag.top ??= stage.scrollTop
    stage.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY)
  })
  image.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return
    drag = undefined
    stage.classList.remove('dragging')
  })

  const dataUrl = file.viewer?.dataUrl
  if (!dataUrl) {
    status.textContent = t('viewer.imageMissing')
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
      status.textContent = t('viewer.imageFailed')
      image.hidden = true
    }
    image.src = dataUrl
  }

  root.querySelector('[data-act="back"]')!.addEventListener('click', () => host.onBack())
  root.querySelector('[data-act="zoom-out"]')!.addEventListener('click', () => zoom(scale - 0.15))
  root.querySelector('[data-act="zoom-in"]')!.addEventListener('click', () => zoom(scale + 0.15))
  root.querySelector('[data-act="fit"]')!.addEventListener('click', () => reset(true))
  root.querySelector('[data-act="actual"]')!.addEventListener('click', () => reset(false))

  const onResize = () => {
    if (fit) apply()
    else if (image.style.margin) anchor()
  }
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
}
