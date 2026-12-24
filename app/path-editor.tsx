import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Trash2 } from 'lucide-react'
import {
  commands,
  editShape,
  moved,
  pathData,
  shapes,
  type Command,
  type Shape,
} from '../lib/geometry'
import type { Version } from '../lib/art'

type Props = { art: Version; commit: (art: Version) => void; close: () => void; zoom: number }
type Drag = {
  inverse: DOMMatrix
  initial: DOMPoint
  shape: Shape
  parts: Command[]
  handle: [number, number] | null
}

export function PathEditor({ art, commit, close, zoom }: Props) {
  const root = useRef<SVGSVGElement>(null)
  const handles = useRef<SVGGElement>(null)
  const [key, select] = useState('')
  const [draft, preview] = useState<Command[]>()
  const [unit, setUnit] = useState(1)
  const drag = useRef<Drag | null>(null)
  const items = useMemo(() => shapes(art), [art])
  const shape = items.find((s) => s.key === key)
  const parts = useMemo(() => commands(shape?.d || ''), [shape])
  const shown = draft || parts
  const [host, attach] = useState<HTMLElement | null>(null)
  useEffect(() => attach(root.current!.closest('main')), [])
  useEffect(() => {
    const matrix = handles.current?.getScreenCTM()
    if (matrix) setUnit(1 / Math.max(0.00001, Math.hypot(matrix.a, matrix.b)))
  }, [shape, zoom])
  function remove() {
    if (shape && items.length > 1) {
      commit(editShape(art, shape, { remove: true }))
      select('')
    }
  }
  useEffect(() => {
    function keyDown(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        /INPUT|TEXTAREA/.test((e.target as Element).tagName)
      )
        return
      if (e.key === 'Escape') close()
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        remove()
      }
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  })
  function start(
    e: React.PointerEvent<SVGGraphicsElement>,
    item: Shape,
    handle: [number, number] | null,
  ) {
    const matrix = e.currentTarget.getScreenCTM()
    if (!matrix || e.button !== 0) return
    const inverse = matrix.inverse()
    if (!Number.isFinite(inverse.a)) return
    e.stopPropagation()
    select(item.key)
    root.current?.setPointerCapture(e.pointerId)
    drag.current = {
      shape: item,
      parts: commands(item.d),
      handle,
      inverse,
      initial: new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse),
    }
  }
  function update(e: React.PointerEvent, finish: boolean) {
    const state = drag.current
    if (!state) return
    const { inverse, initial, handle, parts, shape } = state
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
    const next = moved(parts, handle, point.x - initial.x, point.y - initial.y)
    if (finish) {
      drag.current = null
      preview(undefined)
      if (pathData(next) !== pathData(parts)) commit(editShape(art, shape, { d: pathData(next) }))
    } else preview(next)
  }
  const color = shape?.fill === 'none' ? shape.stroke : shape?.fill
  const hitAreas = useMemo(
    () =>
      items.map((item) => (
        <path
          key={item.key}
          data-shape={item.key}
          d={item.d}
          transform={item.transform}
          fill="transparent"
          fillRule={item.evenOdd ? 'evenodd' : 'nonzero'}
          stroke="transparent"
          strokeWidth={item.fill === 'none' ? 8 : 0}
          vectorEffect="non-scaling-stroke"
          pointerEvents={item.fill === 'none' ? 'stroke' : 'fill'}
          onPointerDown={(e) => start(e, item, null)}
        />
      )),
    [items],
  )
  return (
    <>
      <svg
        ref={root}
        className="editing"
        viewBox={art.viewBox}
        aria-label="Path editor"
        onPointerDown={() => select('')}
        onPointerMove={(e) => update(e, false)}
        onPointerUp={(e) => update(e, true)}
        onLostPointerCapture={() => {
          drag.current = null
          preview(undefined)
        }}
      >
        {hitAreas}
        {shape && (
          <g ref={handles} transform={shape.transform}>
            <path
              d={pathData(shown)}
              pointerEvents="none"
              fill="#7958ff22"
              stroke="#6044e8"
              strokeWidth={1.7}
              vectorEffect="non-scaling-stroke"
            />
            {shown.map(({ coords }, i) => {
              const prev = shown[i - 1]?.coords
              if (coords.length < 4 || !prev?.length) return null
              return (
                <path
                  key={i}
                  d={`M${prev.at(-2)} ${prev.at(-1)}L${coords[0]} ${coords[1]}M${coords.at(-4)} ${coords.at(-3)}L${coords.at(-2)} ${coords.at(-1)}`}
                  stroke="#6242bc"
                  strokeWidth={1}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              )
            })}
            {shown.flatMap(({ coords }, i) =>
              coords.map((x, k) => {
                if (k % 2) return null
                const y = coords[k + 1],
                  anchor = k === coords.length - 2
                const props = {
                  fill: anchor ? 'white' : '#7047ff',
                  stroke: anchor ? '#6744ee' : 'white',
                  strokeWidth: 1.6 * unit,
                  onPointerDown: (e: React.PointerEvent<SVGGraphicsElement>) =>
                    start(e, shape, [i, k]),
                }
                return anchor ? (
                  <rect
                    key={i + '-' + k}
                    {...props}
                    x={x - 4 * unit}
                    y={y - 4 * unit}
                    width={8 * unit}
                    height={8 * unit}
                  />
                ) : (
                  <circle key={i + '-' + k} {...props} cx={x} cy={y} r={4 * unit} />
                )
              }),
            )}
          </g>
        )}
      </svg>
      {host &&
        createPortal(
          <div className="floating node-tools">
            {shape ? (
              <>
                <span>Drag points or handles</span>
                <label
                  title="Shape color"
                  style={{ background: color?.startsWith('#') ? color : 'var(--accent)' }}
                >
                  <input
                    type="color"
                    key={key + color}
                    aria-label="Shape color"
                    defaultValue={color && /^#[a-f\d]{6}$/i.test(color) ? color : '#6744ee'}
                    ref={(node) => {
                      if (node)
                        node.onchange = () => {
                          if (node.value !== color)
                            commit(editShape(art, shape, { color: node.value }))
                        }
                    }}
                  />
                </label>
                <button
                  className="icon"
                  disabled={items.length <= 1}
                  title="Delete shape"
                  aria-label="Delete shape"
                  onClick={remove}
                >
                  <Trash2 size={16} />
                </button>
              </>
            ) : (
              <span>Choose a shape to edit</span>
            )}
            <button className="accent" onClick={close}>
              <Check size={16} />
              Done
            </button>
          </div>,
          host,
        )}
    </>
  )
}
