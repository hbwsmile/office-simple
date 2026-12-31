import { tryCacheOpenedFile } from './cache-open.ts'
import { desktopInvoke, desktopListen, isDesktopApp } from './desktop.ts'
import { userErrorMessage, stageError } from './errors.ts'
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
  let disk: DiskFile
  try {
    disk = await desktopInvoke<DiskFile>('read_disk_file', { path })
  } catch (err) {
    throw stageError('read', err, '无法读取该路径')
  }
  return openDiskPayload(disk)
}

async function openDiskPayload(disk: DiskFile): Promise<OfficeFile> {
  const format = formatFromName(disk.name)
  if (!format) throw stageError('parse', null, '不支持打开这种文件')
  const stamp = now()
  if (format === 'qj') {
    let parsed: OfficeFile
    try {
      parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(disk.bytes))) as OfficeFile
    } catch (err) {
      throw stageError('parse', err, '无效的 .qj 文件')
    }
    const file: OfficeFile = {
      ...parsed,
      sourcePath: disk.path,
      sourceFormat: 'qj',
      updatedAt: stamp,
    }
    return tryCacheOpenedFile(file)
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
  if (format !== 'docx' && format !== 'xlsx' && format !== 'pptx') {
    throw stageError('parse', null, '请选择 DOCX、XLSX 或 PPTX 文件')
  }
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
  try {
    if (format === 'docx') file.writer = await importDocx(buffer)
    if (format === 'xlsx') file.sheet = await importXlsx(buffer)
    if (format === 'pptx') file.slides = await importPptx(buffer)
  } catch (err) {
    throw stageError('parse', err, '无法解析 Office 文件')
  }
  return tryCacheOpenedFile(file)
}

export async function bindOpenedFiles(
  onOpen: (file: OfficeFile | string) => Promise<void>,
  idForPath: (path: string) => string | undefined,
): Promise<void> {
  if (!isDesktopApp()) return
  const opening = new Set<string>()
  const pathErrors = await desktopInvoke<string[]>('take_open_path_errors')
  for (const message of pathErrors) {
    alert(message)
  }
  const openPaths = async (paths: string[]) => {
    for (const path of paths) {
      if (opening.has(path)) continue
      opening.add(path)
      try {
        await onOpen(idForPath(path) ?? await openDiskPath(path))
      } catch (err) {
        console.error(err)
        alert(userErrorMessage(err, '无法打开文件'))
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