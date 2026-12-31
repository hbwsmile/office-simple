import { bytesToBase64 } from './disk-bytes.ts'
import { stageError } from './errors.ts'
import { desktopInvoke, isDesktopApp, isNativeApp } from './desktop.ts'
import type { FileKind, OfficeFile, SheetDoc, SlidesDoc, WriterDoc } from './types.ts'
import { now, uid } from './ids.ts'
import { exportDocx, exportPptx, exportXlsx } from './io.ts'
import { encodeTextBytes, isTextFormat } from './text-codec.ts'

const DB_NAME = 'qingjian-office'
const STORE = 'files'
const VERSION = 1

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function emptyWriter(): WriterDoc {
  return { html: '<p><br></p>' }
}

export function emptySheet(): SheetDoc {
  return { rows: 60, cols: 16, cells: {} }
}

export function emptySlides(): SlidesDoc {
  return {
    slides: [
      {
        id: uid('slide'),
        background: '#f7f1e6',
        elements: [
          {
            id: uid('el'),
            kind: 'text',
            x: 8,
            y: 12,
            w: 84,
            h: 16,
            text: '单击此处添加标题',
            fill: 'transparent',
            color: '#1e3d36',
            fontSize: 36,
            bold: true,
            align: 'center',
          },
          {
            id: uid('el'),
            kind: 'text',
            x: 12,
            y: 30,
            w: 76,
            h: 10,
            text: '单击此处添加副标题',
            fill: 'transparent',
            color: '#4d635c',
            fontSize: 20,
            bold: false,
            align: 'center',
          },
        ],
      },
    ],
  }
}

export async function listFiles(): Promise<OfficeFile[]> {
  if (isNativeApp()) {
    const files = await desktopInvoke<OfficeFile[]>('list_files')
    return files.sort((a, b) => b.updatedAt - a.updatedAt)
  }
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => {
      const files = (req.result as OfficeFile[]).sort((a, b) => b.updatedAt - a.updatedAt)
      resolve(files)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function getFile(id: string): Promise<OfficeFile | undefined> {
  if (isNativeApp()) {
    const file = await desktopInvoke<OfficeFile | null>('get_file', { id })
    return file ?? undefined
  }
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result as OfficeFile | undefined)
    req.onerror = () => reject(req.error)
  })
}

export async function saveAppCopy(file: OfficeFile): Promise<void> {
  const next = { ...file, updatedAt: now() }
  file.updatedAt = next.updatedAt
  if (isNativeApp()) {
    await desktopInvoke('save_file', { file: next })
    return
  }
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).put(next)
  await txDone(tx)
}

export async function writeBackToSource(file: OfficeFile): Promise<void> {
  if (!isDesktopApp() || !file.sourcePath || !file.sourceFormat) return
  let bytes: Uint8Array
  if (file.sourceFormat === 'qj') {
    bytes = new TextEncoder().encode(JSON.stringify(file, null, 2))
  } else if (file.sourceFormat === 'docx' && file.writer) {
    bytes = new Uint8Array(await (await exportDocx(file.writer, file.title)).arrayBuffer())
  } else if (file.sourceFormat === 'xlsx' && file.sheet) {
    bytes = new Uint8Array(await (await exportXlsx(file.sheet)).arrayBuffer())
  } else if (file.sourceFormat === 'pptx' && file.slides) {
    bytes = new Uint8Array(await (await exportPptx(file.slides, file.title)).arrayBuffer())
  } else if (isTextFormat(file.sourceFormat) && file.textDoc) {
    bytes = encodeTextBytes(file.textDoc.text, file.textDoc.encoding)
  } else {
    return
  }
  try {
    await desktopInvoke('write_disk_file', { path: file.sourcePath, bytes_base64: bytesToBase64(bytes) })
  } catch (err) {
    throw stageError('writeBack', err, '无法写入源文件')
  }
}

/** @deprecated Use saveAppCopy and writeBackToSource explicitly. */
export async function saveFile(file: OfficeFile): Promise<void> {
  await saveAppCopy(file)
}

export async function deleteFile(id: string): Promise<void> {
  if (isNativeApp()) {
    await desktopInvoke('delete_file', { id })
    return
  }
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).delete(id)
  await txDone(tx)
}

export async function createFile(kind: FileKind, title?: string): Promise<OfficeFile> {
  const stamp = now()
  const file: OfficeFile = {
    id: uid(kind),
    kind,
    title: title ?? defaultTitle(kind),
    createdAt: stamp,
    updatedAt: stamp,
  }
  if (kind === 'writer') file.writer = emptyWriter()
  if (kind === 'sheet') file.sheet = emptySheet()
  if (kind === 'slides') file.slides = emptySlides()
  await saveAppCopy(file)
  return file
}

export function defaultTitle(kind: FileKind): string {
  if (kind === 'writer') return '未命名文档'
  if (kind === 'sheet') return '未命名表格'
  if (kind === 'slides') return '未命名演示'
  if (kind === 'pdf') return '未命名 PDF'
  if (kind === 'text') return '未命名文本'
  return '未命名图片'
}

export async function desktopStorageDir(): Promise<string | null> {
  if (!isDesktopApp()) return null
  return desktopInvoke<string>('storage_dir')
}
