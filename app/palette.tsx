import { useState } from 'react'
import { Pipette } from 'lucide-react'
import { parseHex } from '../lib/reference'

export function PaletteEditor({
  colors,
  apply,
}: {
  colors: string[]
  apply: (colors: string[], save: boolean) => void
}) {
  const [draft, update] = useState(colors)
  const [paste, setPaste] = useState('')
  const [error, report] = useState('')
  const valid = draft.map(parseHex)
  function change(i: number, color: string) {
    update(draft.map((c, j) => (j === i ? color : c)))
  }
  function importColors() {
    const list = paste
      .trim()
      .split(/[\s,;]+/)
      .map(parseHex)
    if (list.some((c) => !c) || list.length > 6) {
      report('Paste 1 to 6 colors in #RGB or #RRGGBB format.')
      return
    }
    update([...list, ...draft.slice(list.length)])
    setPaste('')
    report('')
  }
  return (
    <div className="palette-edit">
      <p>Pick a swatch or enter its hex code. The six colors guide the next illustration.</p>
      <div className="color-grid">
        {draft.map((c, i) => (
          <div key={i}>
            <label style={{ background: valid[i] || colors[i] }}>
              <Pipette size={17} />
              <input
                type="color"
                value={valid[i] || colors[i]}
                aria-label={'Pick color ' + (i + 1)}
                onChange={(e) => change(i, e.target.value)}
              />
            </label>
            <input
              type="text"
              aria-label={'Hex ' + (i + 1)}
              spellCheck={false}
              maxLength={7}
              value={c}
              aria-invalid={!valid[i]}
              onChange={(e) => change(i, e.target.value)}
            />
          </div>
        ))}
      </div>
      <h2>Paste a palette</h2>
      <div className="paste-row">
        <input
          aria-label="Paste hex colors"
          placeholder="#183B49, #FF5A46, #FFE9B7"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') importColors()
          }}
        />
        <button className="accent" disabled={!paste.trim()} onClick={importColors}>
          Import
        </button>
      </div>
      <p>
        Separate up to six hex codes with spaces or commas. Any remaining swatches stay as they are.
      </p>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={!valid.every(Boolean) || !!paste.trim()}
        onClick={() => apply(valid, false)}
      >
        Use palette
      </button>
      <button
        className="secondary"
        disabled={!valid.every(Boolean) || !!paste.trim()}
        onClick={() => apply(valid, true)}
      >
        Save as brand kit
      </button>
    </div>
  )
}
