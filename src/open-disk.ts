import { saveFile } from './db.ts'
import { desktopInvoke, desktopListen, isDesktopApp } from './desktop.ts'
import { now, uid } from './ids.ts'
import { importDocx, importPptx, importXlsx } from './io.ts'
import { createTextFile, createViewerFile, formatFromName, isImageFormat, isTextFormat, titleFromName } from './media.ts'
import type { OfficeFile } from './types.ts'

type DiskFile = {
  path: string
  name: string
  bytes: number[]
}

export async function openDiskPath(path: string): Promise<OfficeFile> {
  const disk = await desktopInvoke<DiskFile>('read_disk_file', { path })
  const format = formatFromName(disk.name)
  if (!format) throw new Error('不支持打开这种文件')
  const stamp = now()
  if (format === 'qj') {
    const parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(disk.bytes))) as OfficeFile
    const file: OfficeFile = {
      ...parsed,
      sourcePath: disk.path,
      sourceFormat: 'qj',
      updatedAt: stamp,
    }
    await saveFile(file)
    return file
  }
  if (format === 'pdf' || isImageFormat(format)) {
    return createViewerFile({
      name: disk.name,
      bytes: new Uint8Array(disk.bytes),
      sourcePath: disk.path,
    })
  }
  if (isTextFormat(format)) {
    return createTextFile({
      name: disk.name,
      bytes: new Uint8Array(disk.bytes),
      sourcePath: disk.path,
    })
  }
  return importOfficeFile(disk.name, new Uint8Array(disk.bytes).buffer, disk.path)
}

export async function importOfficeFile(name: string, buffer: ArrayBuffer, sourcePath?: string): Promise<OfficeFile> {
  const format = formatFromName(name)
  if (format !== 'docx' && format !== 'xlsx' && format !== 'pptx') throw new Error('请选择 DOCX、XLSX 或 PPTX 文件')
  const kind = format === 'docx' ? 'writer' : format === 'xlsx' ? 'sheet' : 'slides'
  const stamp = now()
  const file: OfficeFile = {
    id: uid(kind),
    kind,
    title: titleFromName(name),
    createdAt: stamp,
    updatedAt: stamp,
    sourcePath,
    sourceFormat: format,
  }
  if (format === 'docx') file.writer = await importDocx(buffer)
  if (format === 'xlsx') file.sheet = await importXlsx(buffer)
  if (format === 'pptx') file.slides = await importPptx(buffer)
  await saveFile(file)
  return file
}

function diskFileName(path: string): string {
  const parts = path.split(/[/\\]/)
  return parts[parts.length - 1] || path
}

let openHintCount = 0
let openHint: HTMLElement | undefined

function paintOpenHint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

function showOpenHint(detail: string): void {
  openHintCount += 1
  if (!openHint?.isConnected) {
    openHint = document.createElement('div')
    openHint.className = 'open-progress'
    openHint.setAttribute('role', 'status')
    openHint.setAttribute('aria-live', 'polite')
    openHint.innerHTML = `
      <div class="open-progress-card">
        <span class="open-progress-spinner" aria-hidden="true"></span>
        <strong>正在打开文件</strong>
        <p data-open-detail></p>
      </div>`
    document.body.append(openHint)
  }
  openHint.querySelector('[data-open-detail]')!.textContent = detail
}

function updateOpenHint(detail: string): void {
  if (!openHint) return
  openHint.querySelector('[data-open-detail]')!.textContent = detail
}

function hideOpenHint(): void {
  openHintCount = Math.max(0, openHintCount - 1)
  if (openHintCount > 0) return
  openHint?.remove()
  openHint = undefined
}

export async function runWithOpenHint<T>(
  name: string,
  work: (setDetail: (detail: string) => void) => Promise<T>,
): Promise<T> {
  showOpenHint(`正在打开「${name}」，请稍候…`)
  try {
    await paintOpenHint()
    return await work(updateOpenHint)
  } finally {
    hideOpenHint()
  }
}

export async function bindOpenedFiles(
  onOpen: (file: OfficeFile | string) => Promise<void>,
  idForPath: (path: string) => string | undefined,
): Promise<void> {
  if (!isDesktopApp()) return
  const opening = new Set<string>()
  const openPaths = async (paths: string[]) => {
    let hinted = false
    try {
      for (const path of paths) {
        if (opening.has(path)) continue
        opening.add(path)
        const name = diskFileName(path)
        if (!hinted) {
          showOpenHint(`正在打开「${name}」，请稍候…`)
          hinted = true
        } else {
          updateOpenHint(`正在打开「${name}」，请稍候…`)
        }
        try {
          await paintOpenHint()
          // Double-clicking an open source should activate its existing tab,
          // not import an older copy over a write that is still in progress.
          const existing = idForPath(path)
          if (existing) {
            updateOpenHint(`正在切换到「${name}」…`)
            await onOpen(existing)
          } else {
            updateOpenHint(`正在读取「${name}」…`)
            await paintOpenHint()
            const file = await openDiskPath(path)
            updateOpenHint(`正在加载「${name}」…`)
            await paintOpenHint()
            await onOpen(file)
          }
        } catch (err) {
          console.error(err)
          if (hinted) {
            hideOpenHint()
            hinted = false
          }
          alert(err instanceof Error ? err.message : '无法打开文件')
        } finally {
          opening.delete(path)
        }
      }
    } finally {
      if (hinted) hideOpenHint()
    }
  }
  await desktopListen<string[]>('opened-files', (paths) => {
    void openPaths(paths)
  })
  const pending = await desktopInvoke<string[]>('take_opened_files')
  if (pending.length) await openPaths(pending)
}
