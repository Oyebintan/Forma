import svgpath from 'svgpath'
import type { Version } from './art.ts'

export type Command = { type: string; coords: number[] }
export function commands(d: string) {
  const path = svgpath(d).abs().unshort().unarc()
  if (path.err) return []
  const result: Command[] = []
  path.iterate(([type, ...args], _, x, y) => {
    if (type === 'H') result.push({ type: 'L', coords: [args[0]!, y] })
    else if (type === 'V') result.push({ type: 'L', coords: [x, args[0]!] })
    else result.push({ type, coords: args })
  })
  return result
}
export const pathData = (parts: Command[]) =>
  parts.map((c) => c.type + c.coords.map((v) => +v.toFixed(5)).join(' ')).join(' ')

export function moved(parts: Command[], handle: [number, number] | null, dx: number, dy: number) {
  return parts.map(({ type, coords }, i) => ({
    type,
    coords: coords.map((v, k) =>
      !handle || (handle[0] === i && handle[1] === k - (k % 2)) ? v + (k % 2 ? dy : dx) : v,
    ),
  }))
}

function pathFor(el: Element) {
  const num = (k: string) => parseFloat(el.getAttribute(k) || '0')
  const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(num)
  switch (el.localName) {
    case 'path':
      return el.getAttribute('d') || ''
    case 'rect': {
      const rx = Math.min(w / 2, num('rx') || num('ry')),
        ry = Math.min(h / 2, num('ry') || num('rx'))
      if (!rx || !ry) return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z'
      const arc = 'a' + rx + ' ' + ry + ' 0 0 1 '
      return `M${x + rx} ${y}h${w - rx * 2}${arc}${rx} ${ry}v${h - ry * 2}${arc}-${rx} ${ry}h${2 * rx - w}${arc}-${rx} -${ry}v${2 * ry - h}${arc}${rx} -${ry}Z`
    }
    case 'ellipse':
    case 'circle': {
      const a = num('rx') || num('r'),
        b = num('ry') || num('r')
      return `M${num('cx') - a} ${num('cy')}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`
    }
    case 'line':
      return `M${num('x1')} ${num('y1')}L${num('x2')} ${num('y2')}`
    default:
      return 'M' + (el.getAttribute('points') || '') + (el.localName === 'polygon' ? 'Z' : '')
  }
}
const geometry = 'path,rect,ellipse,circle,polygon,polyline,line'
function parse(body: string) {
  return new DOMParser().parseFromString(
    '<svg xmlns="http://www.w3.org/2000/svg">' + body + '</svg>',
    'image/svg+xml',
  ).documentElement
}
export function shapes(art: Version) {
  return art.layers.flatMap((layer, i) => {
    if (art.hidden.includes(i)) return []
    const root = parse(layer.body)
    return Array.from(root.querySelectorAll(geometry)).flatMap((node, index) => {
      if (node.closest('defs,mask,clipPath')) return []
      let transform = ''
      for (let el: Element | null = node; el; el = el.parentElement) {
        if (el.hasAttribute('transform')) transform = el.getAttribute('transform') + ' ' + transform
      }
      const fill = node.closest('[fill]')?.getAttribute('fill') || 'black'
      return [
        {
          key: i + '-' + index,
          layer: i,
          index,
          transform,
          d: pathFor(node),
          fill: node.localName === 'line' ? 'none' : fill,
          stroke: node.getAttribute('stroke') || '',
          evenOdd: node.getAttribute('fill-rule') === 'evenodd',
        },
      ]
    })
  })
}
export type Shape = ReturnType<typeof shapes>[number]

export function editShape(
  art: Version,
  shape: Shape,
  edit: { d?: string; color?: string; remove?: boolean },
): Version {
  // Copy just the touched layer. Preserve its original coordinate system and parent groups.
  const layers = art.layers.map((layer, i) => {
    if (shape.layer !== i) return layer
    const root = parse(layer.body)
    const node = root.querySelectorAll(geometry)[shape.index]
    if (edit.remove) node.remove()
    else if (edit.color) {
      if (shape.fill !== 'none') node.setAttribute('fill', edit.color)
      if (shape.fill === 'none' || shape.stroke === shape.fill)
        node.setAttribute('stroke', edit.color)
    } else if (edit.d) {
      const path = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'path')
      for (const attr of node.attributes) {
        if (
          ![
            'x',
            'y',
            'x1',
            'x2',
            'y1',
            'y2',
            'width',
            'height',
            'cx',
            'cy',
            'r',
            'rx',
            'ry',
            'points',
            'd',
          ].includes(attr.name)
        )
          path.setAttribute(attr.name, attr.value)
      }
      path.setAttribute('d', edit.d)
      if (node.localName === 'line') path.setAttribute('fill', 'none')
      node.replaceWith(path)
    }
    return { ...layer, body: root.innerHTML }
  })
  return { ...art, layers, time: Date.now() }
}
