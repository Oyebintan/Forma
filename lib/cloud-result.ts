import { unzipSync, strFromU8 } from 'fflate'
import { ratios, styles } from './art.ts'

export function cloudResults(data: Uint8Array) {
  if (data.length > 40_000_000) throw Error('Choose a Forma ZIP under 40 MB.')
  let count = 0,
    size = 0,
    entries = 0
  const files = unzipSync(data, {
    filter(f) {
      if (++entries > 24) throw Error('Choose an unmodified Forma ZIP.')
      if (!/^Forma-\d{1,12}\.(svg|png)$/.test(f.name) && f.name !== 'brief.json') return false
      size += Math.max(f.originalSize, f.size)
      if (
        size > 64_000_000 ||
        f.originalSize > 18_000_000 ||
        (f.name === 'brief.json' && f.originalSize > 16384) ||
        (f.name.endsWith('.svg') && ++count > 4)
      )
        throw Error('Large archive. Extract and open each SVG separately.')
      return true
    },
  })
  const paths = Object.keys(files).filter((f) => f.endsWith('.svg'))
  if (!paths.length) throw Error('No Forma SVGs found. Choose the ZIP downloaded from Colab.')
  const raw = files['brief.json'] ? JSON.parse(strFromU8(files['brief.json'])) : null
  const brief =
    raw &&
    typeof raw.prompt === 'string' &&
    raw.prompt.trim() &&
    raw.prompt.length <= 500 &&
    styles.includes(raw.style) &&
    typeof raw.ratio === 'string' &&
    Object.hasOwn(ratios, raw.ratio) &&
    Array.isArray(raw.palette) &&
    raw.palette.length === 6 &&
    raw.palette.every((c: unknown) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
      ? {
          prompt: raw.prompt as string,
          palette: raw.palette as string[],
          style: styles.indexOf(raw.style),
          ratio: raw.ratio as string,
        }
      : null
  return paths.map((name) => {
    const png = name.replace('.svg', '.png')
    const img = files[png]
    let original: File | undefined
    if (img?.length > 24 && img[0] === 137 && img[1] === 80 && img[2] === 78 && img[3] === 71) {
      const view = new DataView(img.buffer, img.byteOffset, img.byteLength)
      if (view.getUint32(16) <= 4096 && view.getUint32(20) <= 4096)
        original = new File([new Uint8Array(img)], png, { type: 'image/png' })
    }
    return { svg: strFromU8(files[name]), name, seed: Number(name.slice(6, -4)), brief, original }
  })
}
