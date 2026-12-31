export function pathKey(path: string): string {
  return path.trim().replace(/\//g, '\\').toLowerCase()
}