import { useState } from 'react'
import { ArrowUpRight, Copy, FileUp, Check, Download } from 'lucide-react'
import { cloudBrief, personalize } from '../lib/brief'
import { styles } from '../lib/art'

export function Cloud({
  prompt,
  style,
  ratio,
  palette,
  seed,
  upload,
}: {
  prompt: string
  style: number
  ratio: string
  palette: string[]
  seed: number
  upload: () => void
}) {
  const [avoid, set] = useState('')
  const [count, copy] = useState(0)
  const [busy, wait] = useState(false)
  const [error, report] = useState('')
  const [variations, choose] = useState(1)
  const [exact, lockInks] = useState(true)
  const [number, fix] = useState(seed < 0 ? '' : String(seed))
  const brief = cloudBrief(
    prompt,
    style,
    ratio,
    palette,
    number ? Number(number) : -1,
    avoid,
    variations,
    exact,
  )
  async function notebook() {
    wait(true)
    report('')
    try {
      const res = await fetch('/Forma-Cloud.ipynb')
      if (!res.ok) throw Error('Could not load the notebook. Try again.')
      const file = personalize(await res.json(), brief)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([file], { type: 'application/x-ipynb+json' }))
      link.download = 'Forma-Cloud.ipynb'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch (e) {
      report(e instanceof Error ? e.message : 'Could not create notebook.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="cloud-dialog">
      <div className="summary">
        <span className="sample">
          {palette.map((c, i) => (
            <i key={i} style={{ background: c }} />
          ))}
        </span>
        <b>
          {styles[style]} · {ratio}
        </b>
      </div>
      <p className="excerpt">{prompt.trim() || 'Close this panel and enter your prompt.'}</p>
      <input
        className="field"
        aria-label="Negative prompt"
        maxLength={240}
        placeholder="Exclude from the image (optional)"
        value={avoid}
        onChange={(e) => {
          copy(0)
          set(e.target.value)
        }}
      />
      <div className="project-tools">
        <select
          aria-label="Number of images"
          className="field"
          value={variations}
          onChange={(e) => {
            copy(0)
            choose(+e.target.value)
          }}
        >
          {[1, 2, 3, 4].map((i) => (
            <option key={i} value={i}>
              {i} {i === 1 ? 'image' : 'images'}
            </option>
          ))}
        </select>
        <input
          className="field"
          aria-label="Colab seed"
          inputMode="numeric"
          value={number}
          placeholder="Random seed"
          onChange={(e) => {
            if (/^\d{0,10}$/.test(e.target.value) && Number(e.target.value) <= 4294967295) {
              copy(0)
              fix(e.target.value)
            }
          }}
        />
      </div>
      <label className="opt">
        <input
          type="checkbox"
          checked={exact}
          onChange={(e) => {
            copy(0)
            lockInks(e.target.checked)
          }}
        />
        {exact ? 'Trace with my exact palette' : 'Trace with 12 sampled colors'}
      </label>
      <button className="primary" disabled={busy || !prompt.trim()} onClick={notebook}>
        <Download />
        Download preset notebook
      </button>
      {error && <p role="alert">{error}</p>}
      <h2>Run SDXL on Google Colab</h2>
      <p>
        1.{' '}
        <a href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer">
          Open Colab ↗
        </a>{' '}
        and choose File → Upload notebook. The file includes your prompt and colors.
      </p>
      <p>
        2. Choose a free GPU in Runtime → Change runtime type, then Run all. Free sessions are
        limited. No automatic paid fallback.
      </p>
      <p>
        3. Drop the downloaded Forma.zip here or use the button below. Keep the ZIP for original
        PNGs.
      </p>
      <button className="secondary" onClick={upload}>
        <FileUp />
        Open Colab ZIP or SVG
      </button>
      <details className="comfy">
        <summary>No free Colab GPU? Try Kaggle</summary>
        <p>
          Import the same notebook into a private{' '}
          <a href="https://www.kaggle.com/code" target="_blank" rel="noopener noreferrer">
            Kaggle notebook ↗
          </a>
          . Enable Internet and an available GPU, run all cells and download Forma.zip from the
          working directory. Verification and quota limits may apply.
        </p>
      </details>
      <details className="comfy">
        <summary>Reuse an existing session</summary>
        <p>
          Copy your brief. Enable use_forma in step 3, run the cell, paste into the prompt and run
          step 4. Keep private information out of shared notebooks.
        </p>
        <button
          className="secondary"
          disabled={!prompt.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(brief)
              copy(1)
            } catch {
              copy(-1)
            }
          }}
        >
          {count === 1 ? (
            <>
              <Check />
              Copied
            </>
          ) : (
            <>
              <Copy />
              Copy brief
            </>
          )}
        </button>
        {count === -1 && (
          <textarea
            aria-label="Copy this brief"
            onFocus={(e) => e.target.select()}
            value={brief}
            readOnly
          />
        )}
        <p>
          <a
            href="https://colab.research.google.com/github/Oyebintan/Forma/blob/main/public/Forma-Cloud.ipynb"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open blank notebook <ArrowUpRight size={14} />
          </a>
        </p>
      </details>
    </div>
  )
}
