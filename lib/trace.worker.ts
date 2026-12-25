import { cutout, closestInk } from './background'
import tracer from 'imagetracerjs'
import type { Layer } from './art'

// Use a spread of actual pixel colors so small logos on solid backgrounds are sampled.
function samples(data: Uint8ClampedArray, count: number) {
  const points = []
  const step = 4 * Math.max(1, Math.floor(data.length / 40000))
  for (let i = 0; i < data.length; i += step)
    points.push({ r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] })
  const palette = [points[0]]
  const distance = points.map(() => Infinity)
  while (palette.length < count) {
    const { r, g, b, a } = palette.at(-1)!
    let far = 0
    points.forEach((c, i) => {
      distance[i] = Math.min(
        distance[i],
        (r - c.r) ** 2 + (g - c.g) ** 2 + (b - c.b) ** 2 + (a - c.a) ** 2,
      )
      if (distance[i] > distance[far]) far = i
    })
    if (distance[far] < 36) break
    palette.push(points[far])
  }
  return palette
}

self.onmessage = ({
  data: { image, count, detail, remove, smooth, tolerance, palette },
}: MessageEvent<{
  image: ImageData
  count: number
  detail: number
  remove: boolean
  smooth: boolean
  tolerance: number
  palette?: string[]
}>) => {
  try {
    const { data, width, height } = image
    if (remove) cutout(data, width, height, tolerance)
    let transparent = false
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 96) {
        data.fill(0, i, i + 4)
        transparent = true
      } else data[i + 3] = 255
    }
    const raw = tracer.imagedataToSVG(image, {
      pal: samples(data, count + Number(transparent)),
      colorquantcycles: 4,
      pathomit: [20, 8, 4][detail],
      ltres: smooth ? 1 : 0.25,
      qtres: smooth ? 1.4 : 0.25,
      blurradius: smooth ? 1 : 0,
      blurdelta: 32,
      rightangleenhance: !smooth,
      strokewidth: 0.45,
      roundcoords: 1,
    })
    const groups = new Map<string, string[]>()
    for (const [path] of raw.matchAll(/<path\b[^>]+>/g)) {
      const rgb = path.match(/fill="rgb\((\d+),(\d+),(\d+)\)"/)
      if (!rgb || Number(path.match(/opacity="([^"]+)"/)?.[1] ?? 1) < 0.5) continue
      const source =
        '#' +
        rgb
          .slice(1)
          .map((n) => Number(n).toString(16).padStart(2, '0'))
          .join('')
      const hex = palette ? closestInk(source, palette) : source
      if (!groups.has(hex)) groups.set(hex, [])
      groups.get(hex)!.push(path.replace(/rgb\([^)]+\)/g, hex))
    }
    const layers: Layer[] = Array.from(groups, ([name, paths]) => ({ name, body: paths.join('') }))
    self.postMessage({ layers })
  } catch {
    self.postMessage({ error: true })
  }
}
