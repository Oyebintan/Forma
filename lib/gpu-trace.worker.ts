import { vectorize_rgba } from '@visioncortex/vtracer/pkg/vtracer_wasm.js'
import type { Layer } from './art'

self.onmessage = ({
  data: { image, palette, high },
}: MessageEvent<{
  high?: boolean
  image: ImageData
  palette?: string[]
}>) => {
  try {
    // Cutouts can be regrouped by ink without moving overlapping shapes.
    const svg = vectorize_rgba(new Uint8Array(image.data.buffer), image.width, image.height, {
      ...(palette ? { palette } : { maxColors: high ? 64 : 48 }),
      hierarchical: 'cutout',
      filterSpeckle: 8,
      layerDifference: high ? 10 : 15,
      simplify: high ? 0.7 : 1,
      pathPrecision: 2,
    })
    const groups = new Map<string, string[]>()
    for (const [, d, fill] of svg.matchAll(
      /<path d="([a-z\d.,+\s-]+)" fill="(#[a-f\d]{6})"\s*\/>/gi,
    )) {
      const ink = fill.toLowerCase()
      if (!groups.has(ink)) groups.set(ink, [])
      groups.get(ink)!.push(`<path fill="${ink}" stroke="${ink}" stroke-width="0.45" d="${d}"/>`)
    }
    const layers: Layer[] = Array.from(groups, ([name, paths]) => ({ name, body: paths.join('') }))
    self.postMessage({ layers })
  } catch {
    self.postMessage({ error: true })
  }
}
