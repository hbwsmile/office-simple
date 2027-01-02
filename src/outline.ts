import type { ReadingPosition } from './document-tabs.ts'
import { t } from './i18n.ts'

export function createOutline(root: HTMLElement, stage: HTMLElement, position: ReadingPosition) {
  const compact = matchMedia('(max-width: 800px), (max-width: 1024px) and (pointer: coarse)')
  const toggle = document.createElement('button')
  toggle.dataset.act = 'outline'
  toggle.setAttribute('aria-controls', 'document-outline')
  toggle.innerHTML = `<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor"
    stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
    <path d="M2 4h1m4 0h11M2 10h1m4 0h11M2 16h1m4 0h11"/>
  </svg>${t('outline.toggle')}`
  root.querySelector('.toolbar')!.prepend(toggle)

  const layout = document.createElement('div')
  layout.className = 'outline-layout'
  layout.innerHTML = `
    <div class="outline-shade" hidden></div>
    <aside id="document-outline" aria-label="${t('outline.panel')}">
      <header><strong>${t('outline.panel')}</strong><button aria-label="${t('outline.collapse')}" title="${t('outline.collapse')}">×</button></header>
      <p class="outline-message" role="status" hidden></p>
      <div class="outline-list"></div>
    </aside>`
  stage.before(layout)
  layout.append(stage)
  const panel = layout.querySelector('aside')!
  const shade = layout.querySelector<HTMLElement>('.outline-shade')!
  const message = panel.querySelector<HTMLElement>('.outline-message')!
  const list = panel.querySelector<HTMLElement>('.outline-list')!

  function show(open: boolean) {
    if (!compact.matches) position.outline = open
    panel.hidden = !open
    shade.hidden = !compact.matches || !open
    toggle.setAttribute('aria-expanded', String(open))
  }
  const reset = () => show(!compact.matches && (position.outline ?? true))
  const dismiss = () => {
    show(false)
    toggle.focus({ preventScroll: true })
  }
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !panel.hidden) dismiss()
  }
  toggle.onclick = () => show(!!panel.hidden)
  panel.querySelector('button')!.onclick = shade.onclick = dismiss
  compact.addEventListener('change', reset)
  window.addEventListener('keydown', onKey)
  reset()

  function hint(text = '') {
    message.textContent = text
    message.hidden = !text
  }
  function selected(button?: HTMLButtonElement) {
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    button?.setAttribute('aria-current', 'location')
    if (compact.matches) dismiss()
  }
  function add(title: string, depth: number, jump?: () => boolean | Promise<boolean>) {
    const button = document.createElement('button')
    button.textContent = button.title = title
    button.style.paddingLeft = `${12 + Math.min(depth, 6) * 15}px`
    if (!depth) button.classList.add('outline-main')
    if (jump) button.onclick = async () => {
      if (await jump()) selected(button)
    }
    else button.disabled = true
    list.append(button)
  }
  function dispose() {
    compact.removeEventListener('change', reset)
    window.removeEventListener('keydown', onKey)
  }
  return { add, list, hint, selected, dispose }
}
