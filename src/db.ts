import type { FileKind, OfficeFile, SheetDoc, SlidesDoc, WriterDoc } from './types.ts'
import { now, uid } from './ids.ts'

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
            y: 28,
            w: 84,
            h: 18,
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
            x: 14,
            y: 50,
            w: 72,
            h: 12,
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
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result as OfficeFile | undefined)
    req.onerror = () => reject(req.error)
  })
}

export async function saveFile(file: OfficeFile): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).put({ ...file, updatedAt: now() })
  await txDone(tx)
}

export async function deleteFile(id: string): Promise<void> {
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
  await saveFile(file)
  return file
}

export function defaultTitle(kind: FileKind): string {
  if (kind === 'writer') return '未命名文档'
  if (kind === 'sheet') return '未命名表格'
  return '未命名演示'
}
