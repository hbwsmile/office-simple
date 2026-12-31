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

export async function bindOpenedFiles(
  onOpen: (file: OfficeFile | string) => Promise<void>,
  idForPath: (path: string) => string | undefined,
): Promise<void> {
  if (!isDesktopApp()) return
  const opening = new Set<string>()
  const openPaths = async (paths: string[]) => {
    for (const path of paths) {
      if (opening.has(path)) continue
      opening.add(path)
      try {
        // Double-clicking an open source should activate its existing tab,
        // not import an older copy over a write that is still in progress.
        await onOpen(idForPath(path) ?? await openDiskPath(path))
      } catch (err) {
        console.error(err)
        alert(err instanceof Error ? err.message : '无法打开文件')
      } finally {
        opening.delete(path)
      }
    }
  }
  await desktopListen<string[]>('opened-files', (paths) => {
    void openPaths(paths)
  })
  const pending = await desktopInvoke<string[]>('take_opened_files')
  if (pending.length) await openPaths(pending)
}
