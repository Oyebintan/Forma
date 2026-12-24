import { useState } from 'react'
import { briefs, orchid, studio } from '../lib/studio'
import { wrap, type Version } from '../lib/art'
import { svgURL } from '../lib/files'
import { saveArchive } from '../lib/batch'
export function Collection({
  palette,
  style,
  ratio,
  choose,
}: {
  palette: string[]
  style: number
  ratio: string
  choose: (item: Version) => void
}) {
  const [original, set] = useState(false)
  const [transparent, clear] = useState(false)
  const colors = original ? orchid : palette
  const items = briefs.map(([, prompt]): Version => ({
    ...studio(prompt, style, ratio, colors, 0),
    style,
    ratio,
    palette: colors,
    source: 'Local',
    prompt,
    time: Date.now(),
    hidden: transparent ? [0, 1] : [],
  }))
  return (
    <>
      <p>
        Open a layered illustration or download all six using your current style and aspect ratio.
      </p>
      <div className="set-options">
        <label>
          <input type="checkbox" checked={transparent} onChange={(e) => clear(e.target.checked)} />{' '}
          Transparent
        </label>
        <label>
          <input type="checkbox" checked={original} onChange={(e) => set(e.target.checked)} />{' '}
          Original colors
        </label>
      </div>
      <div className="versions collection">
        {items.map((item, i) => (
          <button key={i} onClick={() => choose(item)}>
            <img alt="" src={svgURL(wrap(item, item.hidden))} />
            <b>{briefs[i][0]}</b>
          </button>
        ))}
      </div>
      <button
        className="primary"
        onClick={() =>
          saveArchive(items.map((result, i) => ({ file: new File([], briefs[i][0]), result })))
        }
      >
        Download collection · 6 SVGs
      </button>
    </>
  )
}
