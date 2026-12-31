import { saveAppCopy } from './db.ts'
import type { OfficeFile } from './types.ts'

export async function tryCacheOpenedFile(file: OfficeFile): Promise<OfficeFile> {
  try {
    await saveAppCopy(file)
  } catch (err) {
    console.warn('Opened without app cache', err)
  }
  return file
}