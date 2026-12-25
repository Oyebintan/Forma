import { useState, useEffect } from 'react'
import { Shapes, Type } from 'lucide-react'
import { element, shapes } from '../lib/elements'
import { g, p, wrap, type Version } from '../lib/art'
import { svgURL } from '../lib/files'

const fonts = { Inter: 'inter', Fraunces: 'fraunces', 'IBM Plex Mono': 'ibm-plex-mono' }
async function outline(text: string, face: keyof typeof fonts, color: string) {
  const [{ parse }, response] = await Promise.all([
    import('opentype.js'),
    fetch('/fonts/' + fonts[face] + '.woff'),
  ])
  if (!response.ok) throw Error('Could not load the typeface.')
  const font = parse(await response.arrayBuffer())
  if (!font.hasChar || [...text].some((c) => !font.charToGlyphIndex(c)))
    throw Error('This typeface supports Latin lettering. Replace unsupported characters.')
  const path = font.getPath(text, 0, 0, 100, { kerning: true })
  const { x1, x2, y1, y2 } = path.getBoundingBox()
  const scale = 100 / Math.max(x2 - x1, y2 - y1, 1)
  return g(p(color, path.toPathData(3)), (-scale * (x1 + x2)) / 2, (-scale * (y1 + y2)) / 2, scale)
}
export function Insert({
  art,
  palette,
  add,
}: {
  art: Version
  palette: string[]
  add: (v: Version) => void
}) {
  const [lettering, mode] = useState(false)
  const [shape, choose] = useState('Spark')
  const [color, ink] = useState(palette[1])
  const [text, write] = useState('Forma')
  const [font, face] = useState<keyof typeof fonts>('Inter')
  const [body, render] = useState('')
  const [error, report] = useState('')
  useEffect(() => {
    let current = true
    render('')
    report('')
    if (!lettering || !text.trim()) return
    const timer = setTimeout(
      () =>
        outline(text.trim(), font, color)
          .then((s) => {
            if (current) render(s)
          })
          .catch((e) => {
            if (current) report(e.message)
          }),
      160,
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [font, text, color, lettering])
  function put() {
    const [l, t, w, h] = art.viewBox.split(' ').map(Number)
    const size = lettering ? Math.min(w * 0.74, h * 0.48) : Math.min(w, h) * 0.3
    const layer = {
      name: lettering ? text.trim() : shape,
      body: g(lettering ? body : element(shape, color), l + w / 2, t + h / 2, size / 100),
    }
    add({ ...art, time: Date.now(), layers: [...art.layers, layer] })
  }
  const icon = (body: string) =>
    svgURL(
      wrap({
        layers: [{ name: 'Preview', body }],
        width: 200,
        height: 200,
        viewBox: '-55 -55 110 110',
      }),
    )
  return (
    <>
      <div className="tabs">
        <button aria-pressed={!lettering} onClick={() => mode(false)}>
          <Shapes />
          Shapes
        </button>
        <button aria-pressed={lettering} onClick={() => mode(true)}>
          <Type />
          Text
        </button>
      </div>
      {lettering ? (
        <>
          <p>
            Lettering becomes editable vector outlines. It keeps its shape without an installed
            font.
          </p>
          <input
            className="field"
            maxLength={72}
            aria-label="Text to outline"
            value={text}
            onChange={(e) => write(e.target.value)}
          />
          <select
            className="field"
            aria-label="Typeface"
            value={font}
            onChange={(e) => face(e.target.value as keyof typeof fonts)}
          >
            {Object.keys(fonts).map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            body && <img className="type-preview" src={icon(body)} alt="Text preview" />
          )}
        </>
      ) : (
        <div className="elements">
          {shapes.map((s) => (
            <button key={s} aria-pressed={shape === s} onClick={() => choose(s)}>
              <img src={icon(element(s, color))} alt="" />
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="inkset">
        {palette.map((c, i) => (
          <button
            key={i}
            aria-label={'Use ' + c}
            style={{ background: c }}
            aria-pressed={c === color}
            onClick={() => ink(c)}
          />
        ))}
        <input
          type="color"
          aria-label="Custom fill"
          value={color}
          onChange={(e) => ink(e.target.value)}
        />
      </div>
      <p>Use Layers to position and resize your new element.</p>
      <button className="primary" disabled={lettering && !body} onClick={put}>
        {lettering ? 'Add lettering' : 'Add shape'}
      </button>
    </>
  )
}
