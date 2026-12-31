import { saveFile } from './db.ts'
import { desktopInvoke, desktopListen, isDesktopApp } from './desktop.ts'
import { now, uid } from './ids.ts'
import { importDocx, importPptx, importXlsx } from './io.ts'
import type { OfficeFile, SourceFormat } from './types.ts'

type DiskFile = {
  path: string
  name: string
  bytes: number[]
}

function bytesOf(disk: DiskFile): ArrayBuffer {
  return new Uint8Array(disk.bytes).buffer
}

function titleOf(name: string): string {
  return name.replace(/\.(docx|xlsx|pptx|qj|json)$/i, '').replace(/\.qj$/i, '') || name
}

function formatOf(name: string): SourceFormat | null {
  const lower = name.toLowerCase()
  if (lower.endsWith('.qj') || lower.endsWith('.qj.json')) return 'qj'
  if (lower.endsWith('.docx')) return 'docx'
  if (lower.endsWith('.xlsx')) return 'xlsx'
  if (lower.endsWith('.pptx')) return 'pptx'
  return null
}

export async function openDiskPath(path: string): Promise<OfficeFile> {
  const disk = await desktopInvoke<DiskFile>('read_disk_file', { path })
  const format = formatOf(disk.name)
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
  const kind = format === 'docx' ? 'writer' : format === 'xlsx' ? 'sheet' : 'slides'
  const file: OfficeFile = {
    id: uid(kind),
    kind,
    title: titleOf(disk.name),
    createdAt: stamp,
    updatedAt: stamp,
    sourcePath: disk.path,
    sourceFormat: format,
  }
  const buffer = bytesOf(disk)
  if (format === 'docx') file.writer = await importDocx(buffer)
  if (format === 'xlsx') file.sheet = await importXlsx(buffer)
  if (format === 'pptx') file.slides = await importPptx(buffer)
  await saveFile(file)
  return file
}

export async function bindOpenedFiles(onOpen: (file: OfficeFile) => void): Promise<void> {
  if (!isDesktopApp()) return
  const seen = new Set<string>()
  const openPaths = async (paths: string[]) => {
    for (const path of paths) {
      if (seen.has(path)) continue
      seen.add(path)
      try {
        onOpen(await openDiskPath(path))
      } catch (err) {
        seen.delete(path)
        console.error(err)
        alert(err instanceof Error ? err.message : '无法打开文件')
      }
    }
  }
  await desktopListen<string[]>('opened-files', (paths) => {
    void openPaths(paths)
  })
  const pending = await desktopInvoke<string[]>('take_opened_files')
  if (pending.length) await openPaths(pending)
}
