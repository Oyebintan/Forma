import { useState, useEffect, useMemo } from 'react'
import {
  ArrowUp,
  ArrowDown,
  Download,
  X,
  Copy,
  Trash2,
  FlipHorizontal,
  FlipVertical,
} from 'lucide-react'
import type { Version } from '../lib/art'
import { duplicate, removeLayer } from '../lib/elements'
import { download } from '../lib/files'
import { shapes } from '../lib/geometry'

// Measure path bounds in artboard coordinates, including any previous transforms.
function center(art: Version, i: number) {
  const [x, y, w, h] = art.viewBox.split(' ').map(Number)
  const fallback = [x + w / 2, y + h / 2]
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  const svg = document.createElementNS(group.namespaceURI!, 'svg')
  svg.setAttribute('style', 'position:fixed;visibility:hidden;width:0;height:0;pointer-events:none')
  svg.append(group)
  for (const item of shapes({ ...art, layers: [art.layers[i]], hidden: [] })) {
    const path = document.createElementNS(group.namespaceURI!, 'path')
    path.setAttribute('d', item.d)
    if (item.transform) path.setAttribute('transform', item.transform)
    group.append(path)
  }
  document.body.append(svg)
  try {
    const box = group.getBBox()
    if (box.width || box.height) return [box.x + box.width / 2, box.y + box.height / 2]
    return fallback
  } finally {
    svg.remove()
  }
}
export function Placement({
  art,
  i,
  commit,
  preview,
  close,
}: {
  art: Version
  i: number
  commit: (v: Version) => void
  preview: (v?: Version) => void
  close: () => void
}) {
  const [values, update] = useState([0, 0, 100, 0, 100])
  const [name, rename] = useState(art.layers[i].name)
  const [fx, flipX] = useState(false),
    [fy, flipY] = useState(false)
  const [, , w, h] = art.viewBox.split(' ').map(Number)
  const [x, y, scale, angle, opacity] = values
  const [cx, cy] = useMemo(() => center(art, i), [art, i])
  const transform = `translate(${(x * w) / 100 + cx} ${(y * h) / 100 + cy}) rotate(${angle}) scale(${(scale / 100) * (fx ? -1 : 1)}${fx === fy ? '' : ' ' + (scale / 100) * (fy ? -1 : 1)}) translate(${-cx} ${-cy})`
  const result = useMemo(() => {
    const changed = x || y || scale !== 100 || angle || fx || fy || opacity !== 100
    const layers = art.layers.map((l, j) =>
      j !== i
        ? l
        : {
            name: name.trim() || l.name,
            body: changed
              ? '<g transform="' +
                transform +
                '" opacity="' +
                opacity / 100 +
                '">' +
                l.body +
                '</g>'
              : l.body,
          },
    )
    return { ...art, layers, time: Date.now() }
  }, [transform, name, opacity, art, i])
  useEffect(() => {
    preview(result)
    return () => preview()
  }, [result])
  function finish(delta: number) {
    const to = i + delta
    const change = (j: number) => (j === i ? to : j === to ? i : j)
    commit({
      ...result,
      layers: result.layers.map((_, j) => result.layers[change(j)]),
      hidden: art.hidden.map(change),
    })
    close()
  }
  return (
    <div className="placement">
      <h2>
        Transform layer
        <button onClick={close} aria-label="Cancel transform">
          <X />
        </button>
      </h2>
      <input
        className="field"
        aria-label="Layer name"
        value={name}
        maxLength={48}
        onChange={(e) => rename(e.target.value)}
      />
      {['Horizontal', 'Vertical', 'Scale', 'Rotate', 'Opacity'].map((s, k) => (
        <label key={s}>
          {s}
          <span>
            {values[k]}
            {k === 3 ? '°' : '%'}
          </span>
          <input
            type="range"
            aria-label={s}
            value={values[k]}
            min={[-100, -100, 5, -180, 1][k]}
            max={[100, 100, 300, 180, 100][k]}
            onChange={(e) => update(values.map((v, j) => (k === j ? +e.target.value : v)))}
          />
        </label>
      ))}
      <div className="transform-tools">
        <button disabled={i === art.layers.length - 1} onClick={() => finish(1)}>
          <ArrowUp />
          Raise
        </button>
        <button disabled={!i} onClick={() => finish(-1)}>
          <ArrowDown />
          Lower
        </button>
        <button aria-pressed={fx} onClick={() => flipX(!fx)}>
          <FlipHorizontal />
          Flip X
        </button>
        <button aria-pressed={fy} onClick={() => flipY(!fy)}>
          <FlipVertical />
          Flip Y
        </button>
        <button
          onClick={() => {
            commit(duplicate(result, i))
            close()
          }}
        >
          <Copy />
          Copy
        </button>
        <button
          disabled={art.layers.length - art.hidden.length <= 1}
          onClick={() => {
            commit(removeLayer(art, i))
            close()
          }}
        >
          <Trash2 />
          Delete
        </button>
      </div>
      <button
        className="secondary"
        onClick={() =>
          download(
            { ...result, hidden: [], layers: [result.layers[i]] },
            result.layers[i].name,
            'SVG',
            1,
          )
        }
      >
        <Download />
        Layer SVG
      </button>
      <button className="primary" onClick={() => finish(0)}>
        Apply transform
      </button>
    </div>
  )
}
