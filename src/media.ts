import { tryCacheOpenedFile } from './cache-open.ts'
import { saveAppCopy } from './db.ts'
import { stageError } from './errors.ts'
import { now, uid } from './ids.ts'
import { decodeTextBytes, isTextFormat } from './text-codec.ts'
import {
  IMAGE_FORMATS,
  TEXT_FORMATS,
  type ImageFormat,
  type OfficeFile,
  type SourceFormat,
} from './types.ts'

export { isTextFormat }

const IMAGE_MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
}

export function isImageFormat(format: string): format is ImageFormat {
  return (IMAGE_FORMATS as readonly string[]).includes(format)
}

export function mimeOf(format: SourceFormat): string {
  if (format === 'pdf') return 'application/pdf'
  if (isImageFormat(format)) return IMAGE_MIME[format]
  if (format === 'json') return 'application/json'
  if (format === 'xml') return 'application/xml'
  if (format === 'csv') return 'text/csv'
  if (format === 'md') return 'text/markdown'
  if (isTextFormat(format)) return 'text/plain'
  return 'application/octet-stream'
}

export function formatFromName(name: string): SourceFormat | null {
  const lower = name.toLowerCase()
  if (lower.endsWith('.qj') || lower.endsWith('.qj.json')) return 'qj'
  if (lower.endsWith('.docx')) return 'docx'
  if (lower.endsWith('.xlsx')) return 'xlsx'
  if (lower.endsWith('.pptx')) return 'pptx'
  if (lower.endsWith('.pdf')) return 'pdf'
  for (const ext of IMAGE_FORMATS) {
    if (lower.endsWith(`.${ext}`)) return ext
  }
  for (const ext of TEXT_FORMATS) {
    if (lower.endsWith(`.${ext}`)) return ext
  }
  return null
}

export function titleFromName(name: string): string {
  return name.replace(/\.(docx|xlsx|pptx|pdf|png|jpe?g|gif|webp|bmp|md|txt|log|csv|json|xml|ya?ml|ini|cfg|qj)$/i, '') || name
}

export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return `data:${mime};base64,${btoa(binary)}`
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',')
  const payload = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  const binary = atob(payload)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export async function createViewerFile(options: {
  name: string
  bytes: Uint8Array
  sourcePath?: string
}): Promise<OfficeFile> {
  const format = formatFromName(options.name)
  if (format !== 'pdf' && !isImageFormat(format ?? '')) {
    throw new Error('不支持打开这种文件')
  }
  const kind = format === 'pdf' ? 'pdf' : 'image'
  const mime = mimeOf(format as SourceFormat)
  const stamp = now()
  const file: OfficeFile = {
    id: uid(kind),
    kind,
    title: titleFromName(options.name),
    createdAt: stamp,
    updatedAt: stamp,
    sourcePath: options.sourcePath,
    sourceFormat: format as SourceFormat,
    viewer: {
      mime,
      dataUrl: bytesToDataUrl(options.bytes, mime),
    },
  }
  if (options.sourcePath) return tryCacheOpenedFile(file)
  await saveAppCopy(file)
  return file
}

export async function createViewerFromBrowserFile(picked: File): Promise<OfficeFile> {
  const bytes = new Uint8Array(await picked.arrayBuffer())
  return createViewerFile({ name: picked.name, bytes })
}

export async function createTextFile(options: {
  name: string
  bytes: Uint8Array
  sourcePath?: string
}): Promise<OfficeFile> {
  const format = formatFromName(options.name)
  if (!format || !isTextFormat(format)) throw new Error('不支持打开这种文件')
  let decoded
  try {
    decoded = decodeTextBytes(options.bytes)
  } catch (err) {
    throw stageError('parse', err, '无法解码文本文件')
  }
  const stamp = now()
  const file: OfficeFile = {
    id: uid('text'),
    kind: 'text',
    title: titleFromName(options.name),
    createdAt: stamp,
    updatedAt: stamp,
    sourcePath: options.sourcePath,
    sourceFormat: format,
    textDoc: decoded,
  }
  if (options.sourcePath) return tryCacheOpenedFile(file)
  await saveAppCopy(file)
  return file
}

export async function createTextFromBrowserFile(picked: File): Promise<OfficeFile> {
  const bytes = new Uint8Array(await picked.arrayBuffer())
  return createTextFile({ name: picked.name, bytes })
}
