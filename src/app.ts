import { getFile } from './db.ts'
import { renderHome } from './home.ts'
import { renderImage } from './image-viewer.ts'
import { bindOpenedFiles } from './open-disk.ts'
import { renderPdf } from './pdf-viewer.ts'
import { renderSheet } from './sheet.ts'
import { renderSlides } from './slides.ts'
import { renderText } from './text-editor.ts'
import type { OfficeFile } from './types.ts'
import { renderWriter } from './writer.ts'

export function startApp(root: HTMLElement): void {
  let cleanup: (() => void) | undefined

  let applyingRoute = false

  const goHome = () => {
    cleanup?.()
    cleanup = undefined
    if (location.hash !== '#/' && location.hash !== '') {
      applyingRoute = true
      location.hash = '#/'
    }
    void renderHome(root, { onOpen: openFile })
  }

  const openFile = (file: OfficeFile) => {
    cleanup?.()
    cleanup = undefined
    const next = `#/${file.kind}/${file.id}`
    if (location.hash !== next) {
      applyingRoute = true
      location.hash = next
    }
    const host = {
      file,
      onBack: goHome,
      onChange: () => undefined,
    }
    if (file.kind === 'writer') cleanup = renderWriter(root, host)
    else if (file.kind === 'sheet') cleanup = renderSheet(root, host)
    else if (file.kind === 'slides') cleanup = renderSlides(root, host)
    else if (file.kind === 'pdf') cleanup = renderPdf(root, host)
    else if (file.kind === 'text') cleanup = renderText(root, host)
    else cleanup = renderImage(root, host)
  }

  const route = async () => {
    if (applyingRoute) {
      applyingRoute = false
      return
    }
    const hash = location.hash.replace(/^#/, '') || '/'
    const parts = hash.split('/').filter(Boolean)
    if (parts.length >= 2) {
      const file = await getFile(parts[1])
      if (file) {
        openFile(file)
        return
      }
    }
    goHome()
  }

  window.addEventListener('hashchange', () => {
    void route()
  })
  void route().then(() => bindOpenedFiles(openFile))
}
