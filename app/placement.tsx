import { useState, useEffect } from 'react'
import { ArrowUp, ArrowDown, Download, X } from 'lucide-react'
import type { Version } from '../lib/art'
import { download } from '../lib/files'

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
  const [values, update] = useState([0, 0, 100, 0])
  const [left, top, w, h] = art.viewBox.split(' ').map(Number)
  const [x, y, scale, angle] = values
  const cx = left + w / 2,
    cy = top + h / 2
  const transform = `translate(${(x * w) / 100 + cx} ${(y * h) / 100 + cy}) rotate(${angle}) scale(${scale / 100}) translate(${-cx} ${-cy})`
  const layers = art.layers.map((l, j) =>
    j === i ? { ...l, body: '<g transform="' + transform + '">' + l.body + '</g>' } : l,
  )
  const result = { ...art, layers, time: Date.now() }
  useEffect(() => {
    preview(result)
    return () => preview()
  }, [values, art])
  function finish(delta: number) {
    const to = i + delta
    const change = (j: number) => (j === i ? to : j === to ? i : j)
    commit({
      ...result,
      layers: layers.map((_, j) => layers[change(j)]),
      hidden: art.hidden.map(change),
    })
    close()
  }
  return (
    <div className="placement">
      <h2>
        {layers[i].name}
        <button onClick={close} aria-label="Cancel transform">
          <X />
        </button>
      </h2>
      {['Horizontal', 'Vertical', 'Scale', 'Rotate'].map((s, k) => (
        <label key={s}>
          {s}{' '}
          <span>
            {values[k]}
            {k === 3 ? '°' : '%'}
          </span>
          <input
            type="range"
            aria-label={s}
            value={values[k]}
            min={[-100, -100, 5, -180][k]}
            max={[100, 100, 300, 180][k]}
            onChange={(e) => update(values.map((v, j) => (k === j ? +e.target.value : v)))}
          />
        </label>
      ))}
      <div>
        <button disabled={i === layers.length - 1} onClick={() => finish(1)}>
          <ArrowUp />
          Raise
        </button>
        <button disabled={!i} onClick={() => finish(-1)}>
          <ArrowDown />
          Lower
        </button>
      </div>
      <button
        className="secondary"
        onClick={() =>
          download({ ...result, hidden: [], layers: [layers[i]] }, layers[i].name, 'SVG', 1)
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
