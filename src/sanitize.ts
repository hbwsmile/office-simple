const ALLOWED = new Set([
  'P',
  'BR',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'UL',
  'OL',
  'LI',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TD',
  'TH',
  'IMG',
  'DIV',
  'SPAN',
  'A',
  'BLOCKQUOTE',
])

function safeUrl(url: string, image: boolean): string | null {
  const trimmed = url.trim()
  if (image) {
    if (trimmed.startsWith('data:image/')) return trimmed
    if (trimmed.startsWith('blob:')) return trimmed
    if (/^https?:\/\//i.test(trimmed)) return trimmed
    return null
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('mailto:')) return trimmed
  return null
}

export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const root = doc.body.firstElementChild
  if (!root) return '<p><br></p>'

  const walk = (node: Node): void => {
    const children = [...node.childNodes]
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) continue
      if (child.nodeType !== Node.ELEMENT_NODE) {
        child.parentNode?.removeChild(child)
        continue
      }
      const el = child as HTMLElement
      if (!ALLOWED.has(el.tagName)) {
        const parent = el.parentNode
        while (el.firstChild) parent?.insertBefore(el.firstChild, el)
        parent?.removeChild(el)
        continue
      }
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase()
        if (el.tagName === 'IMG' && name === 'src') {
          const ok = safeUrl(attr.value, true)
          if (ok) el.setAttribute('src', ok)
          else el.removeAttribute('src')
          continue
        }
        if (el.tagName === 'IMG' && (name === 'alt' || name === 'width' || name === 'height')) continue
        if (el.tagName === 'A' && name === 'href') {
          const ok = safeUrl(attr.value, false)
          if (ok) el.setAttribute('href', ok)
          else el.removeAttribute('href')
          continue
        }
        if (name === 'style') {
          const kept = attr.value
            .split(';')
            .map((part) => part.trim())
            .filter((part) => /^(text-align|font-weight|font-style|text-decoration|width|height)\s*:/i.test(part))
            .join('; ')
          if (kept) el.setAttribute('style', kept)
          else el.removeAttribute('style')
          continue
        }
        if (name === 'colspan' || name === 'rowspan') continue
        el.removeAttribute(attr.name)
      }
      if (el.tagName === 'A') {
        el.setAttribute('rel', 'noopener noreferrer')
        el.setAttribute('target', '_blank')
      }
      walk(el)
    }
  }

  walk(root)
  const out = root.innerHTML.trim()
  return out || '<p><br></p>'
}
