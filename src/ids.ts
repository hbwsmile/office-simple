import { desktopInvoke, isAndroidApp } from './desktop.ts'
import { t } from './i18n.ts'

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
}

export function now(): number {
  return Date.now()
}

export function formatTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const officeMime: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  if (isAndroidApp()) {
    const extension = filename.split('.').pop()!
    try {
      await desktopInvoke('export_document', {
        filename: filename.replace(/[\\/:*?"<>|]/g, '_'),
        mime: officeMime[extension] || blob.type || 'application/octet-stream',
        bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
      })
    } catch (err) {
      console.error(err)
      alert(t('dialog.exportFailed'))
    }
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    // Android providers may report e.g. .md or .ini as generic binary data.
    input.accept = accept
    if (isAndroidApp()) {
      const types = accept.split(',').filter(type => type.includes('/'))
      if (accept.includes('image/')) input.accept = 'image/*'
      else if (types.length === 1) input.accept = types[0]
      else input.accept = '*/*'
    }
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
