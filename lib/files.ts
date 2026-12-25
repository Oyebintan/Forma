import { license } from './credit'
import { wrap } from './art'
import type { Drawing, Version } from './art'

export async function trace(
  file: File,
  count: number,
  detail: number,
  remove: boolean,
  smooth: boolean,
  options: {
    high?: boolean
    gpu?: boolean
    signal?: AbortSignal
    tolerance?: number
    palette?: string[]
  } = {},
): Promise<Drawing> {
  options.signal?.throwIfAborted()
  const image = await createImageBitmap(file)
  const { width, height } = image
  if (width * height > 50000000) {
    image.close()
    throw Error('Choose a smaller image (up to 50 megapixels).')
  }
  const limit = options.gpu ? (options.high ? 2048 : 1280) : [360, 640, 960][detail]
  const factor = Math.min(1, limit / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * factor))
  canvas.height = Math.max(1, Math.round(height * factor))
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const worker = options.gpu
    ? new Worker(new URL('./gpu-trace.worker.ts', import.meta.url))
    : new Worker(new URL('./trace.worker.ts', import.meta.url))
  const { signal, tolerance = 37, palette } = options
  let abort: () => void = () => {}
  try {
    signal?.throwIfAborted()
    return await new Promise<Drawing>((resolve, reject) => {
      abort = () => reject(signal?.reason)
      signal?.addEventListener('abort', abort, { once: true })
      worker.onerror = () => reject(Error('Trace failed. Try a lower detail setting.'))
      worker.onmessage = ({ data }) => {
        if (data.error) reject(Error('Trace failed. Lower detail or try fewer colors.'))
        else if (!data.layers?.length)
          reject(Error('No visible paths. Keep the background or increase detail.'))
        else
          resolve({
            layers: data.layers,
            width,
            height,
            viewBox: '0 0 ' + canvas.width + ' ' + canvas.height,
          })
      }
      worker.postMessage(
        { image: pixels, high: options.high, count, detail, remove, smooth, tolerance, palette },
        [pixels.data.buffer],
      )
    })
  } finally {
    signal?.removeEventListener('abort', abort)
    worker.terminate()
  }
}

// Rebuild AI artwork from a restricted subset of SVG. Never mount foreign markup.
export function readVector(source: string, label = 'Recraft illustration'): Drawing {
  if (source.length > 18_000_000 || /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source))
    throw Error('Unsupported SVG document.')
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const svg = doc.documentElement
  if (svg.localName !== 'svg' || doc.querySelector('parsererror'))
    throw Error('Expected valid SVG artwork.')
  const allowed = new Set(
    'g path rect ellipse circle line polygon polyline defs linearGradient radialGradient stop clipPath mask'.split(
      ' ',
    ),
  )
  const attributes = new Set(
    'd points fill fill-rule clip-rule stroke stroke-linejoin stroke-linecap stroke-width stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity opacity fill-opacity transform cx cy r rx ry x y width height x1 x2 y1 y2 id clip-path mask gradientUnits gradientTransform fx fy fr spreadMethod clipPathUnits maskUnits maskContentUnits offset stop-color stop-opacity'.split(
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
        target.setAttribute(
          name,
          ['fill', 'stroke', 'stop-color'].includes(name)
            ? value.replace(/^#([a-f0-9])([a-f0-9])([a-f0-9])$/i, '#$1$1$2$2$3$3')
            : value,
        )
    }
    const inside = Array.from(el.children, (c) => clean(c, depth + 1)).join('')
    const attrs = Array.from(target.attributes, (a) => a.name + '="' + a.value + '"').join(' ')
    return '<' + el.localName + ' ' + attrs + '>' + inside + '</' + el.localName + '>'
  }
  const box = svg
    .getAttribute('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number) ?? [
    0,
    0,
    parseFloat(svg.getAttribute('width') || ''),
    parseFloat(svg.getAttribute('height') || ''),
  ]
  if (
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    box[2] <= 0 ||
    box[3] <= 0 ||
    Math.max(box[2], box[3]) > 100000 ||
    svg.getElementsByTagName('*').length > 50000
  )
    throw Error('Unsupported SVG size or complexity.')
  const defs: string[] = []
  const layers: Drawing['layers'] = []
  const rootProps = [
    'fill',
    'fill-rule',
    'stroke',
    'stroke-width',
    'stroke-linecap',
    'stroke-linejoin',
    'opacity',
    'transform',
  ]
  const hasRootStyle = rootProps.some(
    (k) =>
      svg.hasAttribute(k) &&
      !(['stroke-linecap', 'stroke-linejoin'].includes(k) && svg.getAttribute(k) === 'round'),
  )
  const root = doc.createElementNS('http://www.w3.org/2000/svg', 'g')
  for (const k of rootProps) if (svg.hasAttribute(k)) root.setAttribute(k, svg.getAttribute(k)!)
  const container = clean(root, 0)
  for (const node of svg.children) {
    if (node.localName === 'defs') {
      defs.push(...Array.from(node.children, (c) => clean(c, 1)))
      continue
    }
    let body = clean(node, 0)
    if (!/<(?:path|circle|rect|ellipse|line|polygon|polyline) /.test(body)) continue
    const title = node.querySelector(':scope > title')?.textContent?.trim()
    const group = node.localName === 'g'
    if (group && /^layer-\d+$/.test(node.id))
      body = body.replace(/^<g id="layer-\d+">([\s\S]*)<\/g>$/, '$1')
    if (hasRootStyle) body = container.replace('</g>', () => body + '</g>')
    layers.push({ name: (title || (group && node.id) || label).slice(0, 80), body })
  }
  if (!layers.length) throw Error('No supported paths. Convert text and images to shapes first.')
  if (layers.length > 80 || (layers.length > 1 && !svg.querySelector(':scope > g'))) {
    const body = layers.map((l) => l.body).join('')
    layers.splice(0, layers.length, { name: label, body })
  } else if (layers.length > 1)
    layers.forEach((l, i) => {
      if (l.name === label) l.name = 'Layer ' + (i + 1)
    })
  const dimension = (k: string, fallback: number) => {
    const v = svg.getAttribute(k) || ''
    return Math.max(
      1,
      Math.round(/^\d+(?:\.\d+)?(?:px)?$/.test(v) && parseFloat(v) > 0 ? parseFloat(v) : fallback),
    )
  }
  const width = dimension('width', box[2]),
    height = dimension('height', box[3])
  if (Math.max(width, height) > 100000) throw Error('SVG exceeds 100,000 pixels.')
  return {
    layers,
    defs: defs.join(''),
    credit: source.includes(license) ? license : '',
    width,
    height,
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
  previewOnly = false,
) {
  const svg = wrap(art, art.hidden)
  let file = new Blob([svg], { type: 'image/svg+xml' })
  if (format === 'PDF' || (format === 'SVG' && optimize))
    file = await (await import('./publish')).publish(art, format)
  else if (format !== 'SVG') {
    const canvas = document.createElement('canvas')
    if (
      Math.max(art.width, art.height) * scale > 8192 ||
      art.width * art.height * scale * scale > 32000000
    )
      throw Error('Image too large. Choose a smaller scale or export SVG.')
    const img = new Image()
    img.src = svgURL(svg)
    await img.decode()
    canvas.width = Math.max(1, Math.round(art.width * scale))
    canvas.height = Math.max(1, Math.round(art.height * scale))
    const ctx = canvas.getContext('2d')!
    if (format === 'JPG') {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    file = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error('Image export failed.'))),
        format === 'JPG' ? 'image/jpeg' : format === 'WebP' ? 'image/webp' : 'image/png',
        0.96,
      ),
    )
  }
  if (format === 'WebP' && file.type !== 'image/webp')
    throw Error('WebP export is unavailable in this browser.')
  const link = document.createElement('a')
  link.download =
    (title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'Forma') + '.' + format.toLowerCase()
  if (previewOnly) return new File([file], link.download, { type: file.type })
  link.href = URL.createObjectURL(file)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  return new File([file], link.download, { type: file.type })
}
