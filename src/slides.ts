import { sourcePathLabel } from './desktop.ts'
import { editorSave, type EditorHost } from './editor-save.ts'
import { t } from './i18n.ts'
import { downloadBlob, pickFile, uid } from './ids.ts'
import { exportPptx, importPptx } from './io.ts'
import type { Slide, SlideEl, SlideElKind } from './types.ts'

function blankSlide(): Slide {
  return { id: uid('slide'), background: '#f7f1e6', elements: [] }
}

function overlaps(a: SlideEl, b: { x: number; y: number; w: number; h: number }, pad = 1.5): boolean {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  )
}

function placeEl(slide: Slide, kind: SlideElKind): { x: number; y: number; w: number; h: number } {
  const w = kind === 'text' ? 36 : 22
  const h = kind === 'text' ? 12 : 18
  for (let y = 44; y <= 100 - h - 4; y += 4) {
    for (let x = 8; x <= 100 - w - 4; x += 4) {
      const box = { x, y, w, h }
      if (!slide.elements.some((el) => overlaps(el, box))) return box
    }
  }
  const n = slide.elements.length
  return {
    x: Math.min(70, 10 + (n % 5) * 4),
    y: Math.min(78, 46 + (n % 4) * 4),
    w,
    h,
  }
}

function makeEl(slide: Slide, kind: SlideElKind): SlideEl {
  const box = placeEl(slide, kind)
  return {
    id: uid('el'),
    kind,
    ...box,
    text: kind === 'text' ? t('slide.doubleClick') : '',
    fill: kind === 'text' ? 'transparent' : '#2f6f5e',
    color: kind === 'text' ? '#1e3d36' : '#f7f1e6',
    fontSize: kind === 'text' ? 22 : 16,
    bold: false,
    align: kind === 'text' ? 'left' : 'center',
  }
}

export function renderSlides(root: HTMLElement, host: EditorHost): () => void {
  const file = host.file
  if (!file.slides) file.slides = { slides: [blankSlide()] }
  const doc = file.slides
  let index = 0
  let selected: string | null = null
  let presenting = false

  root.innerHTML = `
    <div class="editor-shell">
      <header class="topbar">
        <button class="ghost" data-act="back">${t('editor.back')}</button>
        <input class="title-input" value="${file.title.replaceAll('"', '&quot;')}" />
        <span class="save-state" data-save>${t('editor.saved')}</span>
        <span class="save-path" data-path></span>
        <div class="spacer"></div>
        <button class="ghost" data-act="import">${t('editor.importPptx')}</button>
        <button class="ghost" data-act="export">${t('editor.exportPptx')}</button>
        <button class="ghost" data-act="present">${t('editor.present')}</button>
        <button class="primary" data-act="save">${t('editor.save')}</button>
      </header>
      <div class="toolbar">
        <button data-act="add-slide">${t('editor.addSlide')}</button>
        <button data-act="dup-slide">${t('editor.dupSlide')}</button>
        <button data-act="up-slide">${t('editor.moveUp')}</button>
        <button data-act="down-slide">${t('editor.moveDown')}</button>
        <button data-act="del-slide">${t('editor.delSlide')}</button>
        <span class="sep"></span>
        <button data-add="text">${t('editor.textBox')}</button>
        <button data-add="rect">${t('editor.rect')}</button>
        <button data-add="ellipse">${t('editor.ellipse')}</button>
        <button data-add="triangle">${t('editor.triangle')}</button>
        <button data-act="del-el">${t('editor.delEl')}</button>
        <span class="sep"></span>
        <label class="color-lab">${t('editor.fill')} <input type="color" data-fill value="#2f6f5e" /></label>
        <label class="color-lab">${t('editor.fontColor')} <input type="color" data-color value="#1e3d36" /></label>
        <label class="color-lab">${t('editor.background')} <input type="color" data-bg value="#f7f1e6" /></label>
      </div>
      <div class="slides-layout">
        <aside class="slide-list" data-list></aside>
        <div class="stage-wrap" data-stages></div>
      </div>
      <div class="present-layer hidden" data-present>
        <div class="present-stage" data-present-stage></div>
        <div class="present-hint">${t('editor.presentHint')}</div>
        <div class="present-controls">
          <button class="ghost" data-act="previous">${t('editor.prevPage')}</button>
          <button class="ghost" data-act="next">${t('editor.nextPage')}</button>
          <button class="ghost" data-act="stop">${t('editor.exitPresent')}</button>
        </div>
      </div>
    </div>
  `

  const list = root.querySelector<HTMLElement>('[data-list]')!
  const stageWrap = root.querySelector<HTMLElement>('[data-stages]')!
  const presentLayer = root.querySelector<HTMLElement>('[data-present]')!
  const presentStage = root.querySelector<HTMLElement>('[data-present-stage]')!
  const titleInput = root.querySelector<HTMLInputElement>('.title-input')!
  const saveState = root.querySelector<HTMLElement>('[data-save]')!
  const pathEl = root.querySelector<HTMLElement>('[data-path]')!
  pathEl.textContent = sourcePathLabel(file)

  const { persist, schedule } = editorSave(host, saveState, () => {
    file.title = titleInput.value.trim() || t('untitled.slides')
    file.slides = doc
  })

  const current = () => doc.slides[index]

  const drawEl = (el: SlideEl, editable: boolean) => {
    const node = document.createElement('div')
    node.className = `slide-el ${el.kind} align-${el.align}${selected === el.id ? ' selected' : ''}`
    node.dataset.id = el.id
    node.style.left = `${el.x}%`
    node.style.top = `${el.y}%`
    node.style.width = `${el.w}%`
    node.style.height = `${el.h}%`
    node.style.background = el.fill
    node.style.color = el.color
    node.style.setProperty('--slide-size', String(el.fontSize))
    node.style.fontWeight = el.bold ? '700' : '400'
    node.style.textAlign = el.align
    if (el.kind === 'triangle') node.style.clipPath = 'polygon(50% 0, 100% 100%, 0 100%)'
    if (el.kind === 'ellipse') node.style.borderRadius = '50%'
    const text = document.createElement('div')
    text.className = 'slide-el-text'
    text.textContent = el.text
    if (editable && el.kind === 'text') {
      text.contentEditable = 'true'
      text.spellcheck = false
      text.addEventListener('input', () => {
        el.text = text.textContent ?? ''
        schedule()
      })
      text.addEventListener('pointerdown', (ev) => {
        if (ev.pointerType === 'mouse' && selected === el.id) ev.stopPropagation()
      })
    }
    node.append(text)
    if (editable && selected === el.id) {
      const handle = document.createElement('span')
      handle.className = 'resize-handle'
      node.append(handle)
    }
    return node
  }

  const paintStage = (target: HTMLElement, editable: boolean, slide = current()) => {
    target.style.background = slide.background
    target.replaceChildren(...slide.elements.map((el) => drawEl(el, editable)))
  }

  const scrollToCurrent = () => {
    stageWrap.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: 'nearest' })
    list.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const paint = (scroll = false) => {
    const top = stageWrap.scrollTop
    list.replaceChildren(
      ...doc.slides.map((slide, i) => {
        const btn = document.createElement('button')
        btn.className = `thumb${i === index ? ' active' : ''}`
        btn.innerHTML = `<span>${i + 1}</span><em></em>`
        btn.querySelector('em')!.textContent = slide.elements.find((el) => el.text)?.text || t('editor.blankSlide')
        btn.onclick = () => {
          index = i
          selected = null
          paint(true)
        }
        return btn
      }),
    )
    stageWrap.replaceChildren(
      ...doc.slides.map((slide, i) => {
        const node = document.createElement('div')
        node.className = `stage${i === index ? ' active' : ''}`
        node.dataset.index = String(i)
        paintStage(node, true, slide)
        return node
      }),
    )
    if (presenting) paintStage(presentStage, false)
    if (scroll) scrollToCurrent()
    else stageWrap.scrollTop = top
  }

  const findEl = (id: string | null) => current().elements.find((el) => el.id === id)

  const markActive = () => {
    stageWrap.querySelectorAll('.stage').forEach((item, i) => item.classList.toggle('active', i === index))
    list.querySelectorAll('.thumb').forEach((item, i) => item.classList.toggle('active', i === index))
  }

  const syncActiveFromScroll = () => {
    if (stageWrap.contains(document.activeElement)) return
    const stages = [...stageWrap.querySelectorAll<HTMLElement>('.stage')]
    if (!stages.length) return
    const wrapRect = stageWrap.getBoundingClientRect()
    const mid = wrapRect.top + wrapRect.height / 2
    let best = 0
    let bestDist = Infinity
    stages.forEach((stage, i) => {
      const rect = stage.getBoundingClientRect()
      const dist = Math.abs(rect.top + rect.height / 2 - mid)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    if (best === index) return
    index = best
    selected = null
    markActive()
  }

  stageWrap.addEventListener('scroll', syncActiveFromScroll, { passive: true })

  stageWrap.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || ev.button !== 0) return
    const stage = (ev.target as HTMLElement).closest<HTMLElement>('.stage')
    if (!stage) return
    const stageIndex = Number(stage.dataset.index)
    if (stageIndex !== index) {
      index = stageIndex
      selected = null
      markActive()
    }
    const handle = (ev.target as HTMLElement).closest('.resize-handle')
    const node = (ev.target as HTMLElement).closest<HTMLElement>('.slide-el')
    if (!node) {
      selected = null
      paint()
      return
    }
    selected = node.dataset.id ?? null
    const el = findEl(selected)
    if (!el) return
    const rect = stage.getBoundingClientRect()
    const startX = ev.clientX
    const startY = ev.clientY
    const orig = { x: el.x, y: el.y, w: el.w, h: el.h }
    let dragged = false
    const move = (e: PointerEvent) => {
      if (e.pointerId !== ev.pointerId) return
      const dxPx = e.clientX - startX
      const dyPx = e.clientY - startY
      if (!handle && Math.hypot(dxPx, dyPx) < 4) return
      dragged = true
      const dx = (dxPx / rect.width) * 100
      const dy = (dyPx / rect.height) * 100
      if (handle) {
        el.w = Math.min(100 - el.x, Math.max(8, orig.w + dx))
        el.h = Math.min(100 - el.y, Math.max(8, orig.h + dy))
      } else {
        el.x = Math.min(100 - el.w, Math.max(0, orig.x + dx))
        el.y = Math.min(100 - el.h, Math.max(0, orig.y + dy))
      }
      const live = stage.querySelector<HTMLElement>(`:scope > [data-id="${el.id}"]`)
      if (live) {
        live.style.left = `${el.x}%`
        live.style.top = `${el.y}%`
        live.style.width = `${el.w}%`
        live.style.height = `${el.h}%`
      }
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== ev.pointerId) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (!dragged && el.kind === 'text' && e.type !== 'pointercancel') {
        node.querySelector<HTMLElement>('.slide-el-text')?.focus()
      } else if (dragged) schedule()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    stageWrap.querySelectorAll('.slide-el').forEach((item) => item.classList.toggle('selected', item === node))
    if (!handle) {
      stageWrap.querySelector('.resize-handle')?.remove()
      const grip = document.createElement('span')
      grip.className = 'resize-handle'
      node.append(grip)
    }
  })

  const startPresent = () => {
    presenting = true
    presentLayer.classList.remove('hidden')
    paintStage(presentStage, false)
  }
  const stopPresent = () => {
    presenting = false
    presentLayer.classList.add('hidden')
  }

  root.querySelector('.toolbar')!.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button')
    if (!btn) return
    const act = btn.getAttribute('data-act')
    const add = btn.getAttribute('data-add') as SlideElKind | null
    if (act === 'add-slide') {
      doc.slides.splice(index + 1, 0, blankSlide())
      index += 1
      selected = null
    }
    if (act === 'dup-slide') {
      const copy = structuredClone(current())
      copy.id = uid('slide')
      copy.elements = copy.elements.map((el) => ({ ...el, id: uid('el') }))
      doc.slides.splice(index + 1, 0, copy)
      index += 1
      selected = null
    }
    if (act === 'up-slide' && index > 0) {
      ;[doc.slides[index - 1], doc.slides[index]] = [doc.slides[index], doc.slides[index - 1]]
      index -= 1
    }
    if (act === 'down-slide' && index < doc.slides.length - 1) {
      ;[doc.slides[index + 1], doc.slides[index]] = [doc.slides[index], doc.slides[index + 1]]
      index += 1
    }
    if (act === 'del-slide' && doc.slides.length > 1) {
      doc.slides.splice(index, 1)
      index = Math.min(index, doc.slides.length - 1)
    }
    if (add) {
      const el = makeEl(current(), add)
      current().elements.push(el)
      selected = el.id
      paint(true)
      schedule()
      if (add === 'text') {
        const editable = stageWrap.querySelector<HTMLElement>(`[data-index="${index}"] [data-id="${el.id}"] .slide-el-text`)
        if (editable) {
          editable.focus()
          const range = document.createRange()
          range.selectNodeContents(editable)
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
        }
      }
      return
    }
    if (act === 'del-el' && selected) {
      current().elements = current().elements.filter((el) => el.id !== selected)
      selected = null
    }
    paint(true)
    schedule()
  })

  root.querySelector<HTMLInputElement>('[data-fill]')!.addEventListener('input', (ev) => {
    const el = findEl(selected)
    if (!el) return
    el.fill = (ev.target as HTMLInputElement).value
    paint()
    schedule()
  })
  root.querySelector<HTMLInputElement>('[data-color]')!.addEventListener('input', (ev) => {
    const el = findEl(selected)
    if (!el) return
    el.color = (ev.target as HTMLInputElement).value
    paint()
    schedule()
  })
  root.querySelector<HTMLInputElement>('[data-bg]')!.addEventListener('input', (ev) => {
    current().background = (ev.target as HTMLInputElement).value
    paint()
    schedule()
  })

  root.querySelector('.topbar')!.addEventListener('click', (ev) => {
    const act = (ev.target as HTMLElement).closest('button')?.getAttribute('data-act')
    if (act === 'back') host.onBack()
    if (act === 'save') void persist()
    if (act === 'present') startPresent()
    if (act === 'export') {
      void persist().then(async saved => {
        if (!saved) return
        downloadBlob(await exportPptx(doc, file.title), `${file.title}.pptx`)
      })
    }
    if (act === 'import') {
      void pickFile('.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation').then(async (picked) => {
        if (!picked) return
        const imported = await importPptx(await picked.arrayBuffer())
        if (!stageWrap.isConnected) return
        doc.slides = imported.slides
        index = 0
        file.title = picked.name.replace(/\.pptx$/i, '') || file.title
        titleInput.value = file.title
        paint()
        schedule()
      })
    }
  })

  presentLayer.addEventListener('click', (ev) => {
    const action = (ev.target as HTMLElement).closest('button')?.dataset.act
    if (action === 'stop') stopPresent()
    else if (action === 'previous') index = Math.max(0, index - 1)
    else if (index < doc.slides.length - 1) index += 1
    else stopPresent()
    paint(true)
  })

  titleInput.addEventListener('input', schedule)
  titleInput.addEventListener('keydown', (ev) => ev.stopPropagation())

  const onKey = (ev: KeyboardEvent) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault()
      void persist()
    }
    if (!presenting) return
    if (ev.key === 'Escape') stopPresent()
    if (ev.key === 'ArrowRight' || ev.key === ' ') {
      ev.preventDefault()
      if (index < doc.slides.length - 1) index += 1
      paint()
    }
    if (ev.key === 'ArrowLeft') {
      index = Math.max(0, index - 1)
      paint()
    }
  }
  window.addEventListener('keydown', onKey)

  paint()

  return () => {
    window.removeEventListener('keydown', onKey)
  }
}
