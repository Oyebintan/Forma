import { wrap } from './art'
import type { Drawing, Version } from './art'

export async function trace(
  file: File,
  count: number,
  detail: number,
  remove: boolean,
  smooth: boolean,
): Promise<Drawing> {
  const image = await createImageBitmap(file)
  const { width, height } = image
  if (width * height > 50000000) {
    image.close()
    throw Error('Choose a smaller image (up to 50 megapixels).')
  }
  const factor = Math.min(1, [360, 640, 960][detail] / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * factor))
  canvas.height = Math.max(1, Math.round(height * factor))
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const worker = new Worker(new URL('./trace.worker.ts', import.meta.url))
  try {
    return await new Promise<Drawing>((resolve, reject) => {
      worker.onerror = () => reject(Error('Trace failed. Try a lower detail setting.'))
      worker.onmessage = ({ data }) => {
        if (!data.layers?.length)
          reject(Error('No visible paths. Keep the background or increase detail.'))
        else
          resolve({
            layers: data.layers,
            width,
            height,
            viewBox: '0 0 ' + canvas.width + ' ' + canvas.height,
          })
      }
      worker.postMessage({ image: pixels, count, detail, remove, smooth }, [pixels.data.buffer])
    })
  } finally {
    worker.terminate()
  }
}

// Rebuild AI artwork from a restricted subset of SVG. Never mount foreign markup.
export function readVector(source: string): Drawing {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('Unsupported SVG document.')
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const svg = doc.documentElement
  if (svg.localName !== 'svg' || doc.querySelector('parsererror'))
    throw Error('Expected SVG artwork from Recraft.')
  const allowed = new Set(
    'g path rect ellipse circle line polygon polyline defs linearGradient radialGradient stop clipPath mask'.split(
      ' ',
    ),
  )
  const attributes = new Set(
    'd points fill fill-rule clip-rule stroke stroke-linejoin stroke-linecap stroke-width stroke-miterlimit stroke-opacity opacity fill-opacity transform cx cy r rx ry x y width height x1 x2 y1 y2 id clip-path mask gradientUnits gradientTransform offset stop-color stop-opacity'.split(
      ' ',
    ),
  )
  function clean(el: Element, depth: number): string {
    if (!allowed.has(el.localName) || depth > 48) return ''
    const target = doc.createElementNS('http://www.w3.org/2000/svg', el.localName)
    for (const { name, value } of el.attributes) {
      if (
        attributes.has(name) &&
        /^[\w\s#.,%+\-()]+$/.test(value) &&
        (!/url/i.test(value) || /^url\(#[\w-]+\)$/.test(value))
      )
        target.setAttribute(name, value)
    }
    const inside = Array.from(el.children, (c) => clean(c, depth + 1)).join('')
    const attrs = Array.from(target.attributes, (a) => a.name + '="' + a.value + '"').join(' ')
    return '<' + el.localName + ' ' + attrs + '>' + inside + '</' + el.localName + '>'
  }
  const box = svg.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number) ?? [
    0,
    0,
    parseFloat(svg.getAttribute('width') || ''),
    parseFloat(svg.getAttribute('height') || ''),
  ]
  const body = Array.from(svg.children, (c) => clean(c, 0)).join('')
  if (
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    box[2] <= 0 ||
    box[3] <= 0 ||
    !/<(path|circle|rect|polygon) /.test(body)
  )
    throw Error('Recraft returned an unsupported vector.')
  return {
    layers: [{ name: 'Recraft illustration', body }],
    width: Math.round(box[2]),
    height: Math.round(box[3]),
    viewBox: box.join(' '),
  }
}

export function svgURL(svg: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
export async function download(
  art: Version,
  title: string,
  format: string,
  scale: number,
  optimize = false,
) {
  const svg = wrap(art, art.hidden)
  let file = new Blob([svg], { type: 'image/svg+xml' })
  if (format === 'PDF' || (format === 'SVG' && optimize))
    file = await (await import('./publish')).publish(art, format)
  else if (format !== 'SVG') {
    const img = new Image()
    img.src = svgURL(svg)
    await img.decode()
    const canvas = document.createElement('canvas')
    if (
      Math.max(art.width, art.height) * scale > 8192 ||
      art.width * art.height * scale * scale > 32000000
    )
      throw Error('Image too large. Choose a smaller scale or export SVG.')
    canvas.width = art.width * scale
    canvas.height = art.height * scale
    const ctx = canvas.getContext('2d')!
    if (format === 'JPG') {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    file = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error('Image export failed.'))),
        format === 'JPG' ? 'image/jpeg' : 'image/png',
        0.96,
      ),
    )
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download =
    (title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Forma') + '.' + format.toLowerCase()
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
