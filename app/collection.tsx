import { cityBriefs, citrus, cityArt } from '../lib/city'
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
  const [city, switchSet] = useState(false)
  const colors = original ? (city ? citrus : orchid) : palette
  const options = city ? cityBriefs : briefs
  const render = city ? cityArt : studio
  const items = options.map(([, prompt]): Version => ({
    ...render(prompt, style, ratio, colors, 0),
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
      <div className="tabs">
        <button aria-pressed={!city} onClick={() => switchSet(false)}>
          Digital life
        </button>
        <button
          aria-pressed={city}
          onClick={() => {
            switchSet(true)
            set(true)
          }}
        >
          City stories
        </button>
      </div>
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
            <b>{options[i][0]}</b>
          </button>
        ))}
      </div>
      <button
        className="primary"
        onClick={() =>
          saveArchive(items.map((result, i) => ({ file: new File([], options[i][0]), result })))
        }
      >
        Download collection · 6 SVGs
      </button>
    </>
  )
}
