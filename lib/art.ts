export const palettes = {
  Coast: ['#102942', '#14658a', '#47bfd0', '#fa5036', '#ffaf54', '#fff3d6'],
  Lagoon: ['#102943', '#207979', '#94dac4', '#f37860', '#59b5dc', '#fff9df'],
  Lilac: ['#21204a', '#5753a5', '#b0a3fa', '#f05189', '#ffc1ac', '#fff5e1'],
  Grove: ['#102f26', '#397061', '#a5c481', '#e45436', '#efc46e', '#fff6de'],
  Midnight: ['#0c1330', '#204277', '#508bc5', '#fc6858', '#354a88', '#fff0ce'],
  Ember: ['#3b1934', '#872949', '#dc6051', '#ff8535', '#ffc572', '#fff5e5'],
}
export const styles = ['Flat vector', 'Line art', 'Duotone', 'Gradient', 'Retro', 'Mono']
export const ratios: Record<string, number[]> = {
  '1:1': [1024, 1024],
  '4:3': [1280, 960],
  '3:4': [960, 1280],
  '16:9': [1536, 864],
  '9:16': [864, 1536],
}
export const examples = [
  'A red and white lighthouse on a rocky cliff, with ocean waves and seagulls at sunset',
  'A cyclist riding with a basket of flowers',
  'A yellow danfo bus in Lagos',
  'A latte with coffee beans',
  'A vinyl record on a turntable',
  'A monstera in a hand-painted pot',
  'A cozy cabin among pine trees under snowy mountains at dawn',
  'A sailboat on a turquoise sea beneath the setting sun',
  'A fox floating among stars and planets',
  'A cactus under the desert sun',
  'A rocket ship floating among stars and planets',
  'An orange cat among the mountain pines',
  'A pink flamingo by the ocean',
  'A retro camera with little sparkles',
  'A hot cup of coffee and a croissant',
  'Snowy peaks reflected in a quiet alpine lake',
  'A city skyline at night with a crescent moon',
]
export type Layer = { name: string; body: string }
export type Drawing = {
  width: number
  height: number
  viewBox: string
  layers: Layer[]
  defs?: string
  credit?: string
}
export type Version = Drawing & {
  traceId?: number
  originId?: number
  model?: string
  prompt: string
  style: number
  palette: string[]
  ratio: string
  hidden: number[]
  seed?: number
  projectTitle?: string
  source: 'Local' | 'AI' | 'Trace' | 'SVG' | 'Canvas'
  time: number
}
export function wrap(art: Drawing, hidden: number[] = []) {
  const layers = art.layers
    .map(({ name, body }, i) =>
      hidden.includes(i)
        ? ''
        : `<g id="layer-${i + 1}"><title>${name
            .replace(/[\x00-\x08\x0b-\x0c\x0e-\x1f]/g, '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')}</title>${body}</g>`,
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${art.width}" height="${art.height}" viewBox="${art.viewBox}" stroke-linejoin="round" stroke-linecap="round">${art.credit || ''}<defs>${art.defs || ''}</defs>${layers}</svg>`
}
export function seeded(seed: number) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
export const p = (fill: string, d: string) => `<path fill="${fill}" d="${d}"/>`
export const line = (stroke: string, w: number, d: string) =>
  `<path fill="none" stroke="${stroke}" stroke-width="${w}" d="${d}"/>`
export const dot = (fill: string, x: number, y: number, r: number) =>
  `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`
export const rect = (fill: string, x: number, y: number, w: number, h: number) =>
  `<rect fill="${fill}" x="${x}" y="${y}" width="${w}" height="${h}"/>`
export const g = (body: string, x = 0, y = 0, s = 1, ang = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})">${body}</g>`
export const opacity = (body: string, a: number) => `<g opacity="${a}">${body}</g>`
export function mix(a: string, b: string, t: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export function gradient(id: string, a: string, b: string) {
  return `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
}
