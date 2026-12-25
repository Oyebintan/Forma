import { dot, g, p, rect, type Version } from './art.ts'
import { closestInk } from './background.ts'
export const shapes = [
  'Circle',
  'Square',
  'Pill',
  'Star',
  'Burst',
  'Flower',
  'Diamond',
  'Arch',
  'Arrow',
  'Heart',
  'Spark',
  'Ring',
]
function polygon(points: number, r: number) {
  return (
    Array.from({ length: points * 2 }, (_, i) => {
      const a = (Math.PI * i) / points - Math.PI / 2
      return (
        (i ? 'L' : 'M') +
        (Math.cos(a) * (i % 2 ? r : 50)).toFixed(2) +
        ' ' +
        (Math.sin(a) * (i % 2 ? r : 50)).toFixed(2)
      )
    }).join('') + 'Z'
  )
}
export function element(name: string, color: string) {
  switch (name) {
    case 'Circle':
      return dot(color, 0, 0, 50)
    case 'Square':
      return rect(color, -50, -50, 100, 100)
    case 'Pill':
      return '<rect x="-50" y="-22" width="100" height="44" rx="22" fill="' + color + '"/>'
    case 'Star':
      return p(color, polygon(5, 23))
    case 'Burst':
      return p(color, polygon(16, 38))
    case 'Flower':
      return (
        Array.from({ length: 9 }, (_, i) => g(dot(color, 0, -28, 20), 0, 0, 1, i * 40)).join('') +
        dot(color, 0, 0, 22)
      )
    case 'Diamond':
      return p(color, polygon(4, 35.36))
    case 'Arch':
      return p(color, 'M-43 50V-7a43 43 0 1 1 86 0V50Z')
    case 'Arrow':
      return p(color, 'M-50 -11H8L-12 -32L4 -48L50 0L4 48L-12 32L8 11H-50Z')
    case 'Heart':
      return p(color, 'M0-22C-15-58-60-39-47-5Q-42 14 0 44Q42 14 47-5C60-39 15-58 0-22')
    case 'Ring':
      return '<circle fill="none" r="40" stroke-width="20" stroke="' + color + '"/>'
    default:
      return p(color, 'M0-50Q5-4 50 0Q4 5 0 50Q-5 5-50 0Q-5-5 0-50')
  }
}
export function recolor(art: Version, change: (hex: string) => string) {
  const replace = (s: string) =>
    s.replace(
      /((?:fill|stroke|stop-color)=")(#[a-f0-9]{6})"/gi,
      (_, prop, hex) => prop + change(hex) + '"',
    )
  return {
    ...art,
    time: Date.now(),
    layers: art.layers.map((l) => ({
      name: /^#[a-f0-9]{6}$/i.test(l.name) ? change(l.name) : l.name,
      body: replace(l.body),
    })),
    defs: replace(art.defs || ''),
  }
}
export function applyInks(art: Version, palette: string[]) {
  const cache = new Map<string, string>()
  const next = recolor(art, (c) => {
    if (!cache.has(c)) cache.set(c, closestInk(c, palette))
    return cache.get(c)!
  })
  return { ...next, palette }
}
export function removeLayer(art: Version, i: number) {
  if (art.layers.length - art.hidden.length <= 1 && !art.hidden.includes(i)) return art
  return {
    ...art,
    time: Date.now(),
    layers: art.layers.filter((_, j) => j !== i),
    hidden: art.hidden.filter((j) => j !== i).map((j) => (j > i ? j - 1 : j)),
  }
}
export function duplicate(art: Version, i: number) {
  const [, , w, h] = art.viewBox.split(' ').map(Number)
  const layer = art.layers[i]
  const prefix = 'copy' + Date.now() + '-'
  const ids = new Set(Array.from(layer.body.matchAll(/ id="([\w-]+)"/g), (m) => m[1]))
  const copy = layer.body
    .replace(/ id="([\w-]+)"/g, ' id="' + prefix + '$1"')
    .replace(/url\(#([\w-]+)\)/g, (v, id) => (ids.has(id) ? 'url(#' + prefix + id + ')' : v))
  const layers = art.layers.slice()
  layers.splice(i + 1, 0, { name: layer.name + ' copy', body: g(copy, w * 0.03, h * 0.03) })
  return { ...art, time: Date.now(), layers, hidden: art.hidden.map((j) => (j > i ? j + 1 : j)) }
}
