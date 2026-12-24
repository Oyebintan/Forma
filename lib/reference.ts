import { mix } from './art.ts'

export type Look = { palette: string[]; style: number; styleId?: string }
export type Preset = Look & { name: string }

export const isStyleId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)

// Median cut partitions a downsampled color histogram along the widest channel.
type Pixel = [number, number, number]
function range(box: Pixel[], axis: number) {
  let lo = 255,
    hi = 0
  for (const c of box) {
    lo = Math.min(lo, c[axis])
    hi = Math.max(hi, c[axis])
  }
  return hi - lo
}
const brightness = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
function hex(c: number[]) {
  return '#' + c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')
}
export function sampleReference(frames: Uint8ClampedArray[]): Look {
  const pixels: Pixel[] = []
  for (const frame of frames)
    for (let i = 0; i < frame.length; i += 4) {
      if (frame[i + 3] > 128) pixels.push([frame[i], frame[i + 1], frame[i + 2]])
    }
  if (!pixels.length) throw Error('The references are transparent. Choose visible artwork.')
  const boxes = [pixels]
  while (boxes.length < 6) {
    let best = 0,
      target = 0,
      axis = 0
    boxes.forEach((box, i) => {
      for (let c = 0; c < 3; c++) {
        const score = range(box, c) * Math.sqrt(box.length)
        if (score > best) {
          best = score
          target = i
          axis = c
        }
      }
    })
    if (!best) break
    const box = boxes[target].sort((a, b) => a[axis] - b[axis])
    let mid = Math.floor(box.length / 2)
    const value = box[mid][axis]
    while (mid > 0 && box[mid - 1][axis] === value) mid--
    if (mid === 0) while (mid < box.length && box[mid][axis] === value) mid++
    boxes.push(box.splice(mid))
  }
  const averages = boxes.map((box) =>
    [0, 1, 2].map((axis) => box.reduce((n, c) => n + c[axis], 0) / box.length),
  )
  averages.sort((a, b) => brightness(a) - brightness(b))
  const palette = averages.map(hex)
  if (brightness(averages[0]) > 94) palette.unshift(mix(palette[0], '#000000', 0.62))
  if (brightness(averages.at(-1)!) < 200) palette.push(mix(palette.at(-1)!, '#ffffff', 0.83))
  while (palette.length < 6) {
    let gap = 0
    for (let i = 1; i < palette.length; i++) {
      const difference = (i: number) =>
        [1, 3, 5].reduce(
          (n, k) =>
            n +
            Math.abs(
              parseInt(palette[i].slice(k, k + 2), 16) -
                parseInt(palette[i - 1].slice(k, k + 2), 16),
            ),
          0,
        )
      if (difference(i) > difference(gap + 1)) gap = i - 1
    }
    palette.splice(gap + 1, 0, mix(palette[gap], palette[gap + 1], 0.5))
  }
  while (palette.length > 6) palette.splice(2, 1)
  const grayscale = averages.every((c) => Math.max(...c) - Math.min(...c) < 15)
  const style = grayscale ? (averages.length <= 2 ? 5 : 1) : averages.length === 2 ? 2 : 0
  return { palette, style }
}

export async function prepareImages(files: File[], remote: boolean) {
  const samples: Uint8ClampedArray[] = []
  const images: string[] = []
  for (const file of files) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 20 * 1024 ** 2)
      throw Error('Choose PNG, JPG or WebP files up to 20 MB each.')
    const img = await createImageBitmap(file)
    try {
      if (img.width * img.height > 50000000) throw Error('Choose images under 50 megapixels.')
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      canvas.width = canvas.height = 64
      ctx.drawImage(img, 0, 0, 64, 64)
      samples.push(ctx.getImageData(0, 0, 64, 64).data)
      if (remote) {
        const factor = Math.min(1, 960 / Math.max(img.width, img.height))
        canvas.width = Math.max(1, Math.round(img.width * factor))
        canvas.height = Math.max(1, Math.round(img.height * factor))
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        images.push(canvas.toDataURL('image/jpeg', 0.89))
      }
    } finally {
      img.close()
    }
  }
  return { ...sampleReference(samples), images }
}

export function parseHex(value: string) {
  const c = value.trim().replace(/^#/, '').toLowerCase()
  if (/^[a-f0-9]{3}$/.test(c))
    return (
      '#' +
      c
        .split('')
        .map((v) => v + v)
        .join('')
    )
  return /^[a-f0-9]{6}$/.test(c) ? '#' + c : ''
}
