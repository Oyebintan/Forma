import { strToU8, zipSync } from 'fflate'
import { wrap, type Version } from './art.ts'

export type Entry = { file: File; result?: Version; error?: string }

export function zipResults(entries: Entry[]) {
  const files: Record<string, Uint8Array> = {}
  entries.forEach(({ file, result }, i) => {
    if (!result) return
    const name =
      file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[^\p{L}\p{N} _-]/gu, '')
        .trim()
        .slice(0, 100) || 'image'
    files[String(i + 1).padStart(2, '0') + '-' + name + '.svg'] = strToU8(
      wrap(result, result.hidden),
    )
  })
  return zipSync(files, { level: 1 })
}
export function saveArchive(entries: Entry[]) {
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(
    new Blob([new Uint8Array(zipResults(entries))], { type: 'application/zip' }),
  )
  anchor.download = 'Forma-vectors.zip'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
}
