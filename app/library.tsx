import { useEffect, useState } from 'react'
import { get, set } from 'idb-keyval'
import { Check, ImagePlus, Trash2, LoaderCircle, Copy } from 'lucide-react'
import { styles } from '../lib/art'
import { prepareImages, type Look, type Preset } from '../lib/reference'

type Props = {
  mode: 'Brand kits' | 'Reference styles'
  current: Look
  apply: (preset: Preset) => void
  apiKey: string
  connect: () => void
  lock: (value: boolean) => void
}

function Sample({ look }: { look: Look }) {
  return (
    <div className="look">
      <span className="sample">
        {look.palette.map((c, i) => (
          <i key={i} style={{ background: c }} />
        ))}
      </span>
      <small>{look.styleId ? 'Recraft AI' : styles[look.style]}</small>
    </div>
  )
}

export function Library({ mode, current, apply, apiKey, connect, lock }: Props) {
  const reference = mode === 'Reference styles'
  const storage = 'forma:' + mode
  const [items, list] = useState<Preset[]>([])
  const [name, rename] = useState('')
  const [busy, working] = useState(false)
  const [error, report] = useState('')
  const [files, choose] = useState<File[]>([])
  const [preview, show] = useState<Look>()
  const [remove, confirm] = useState('')
  const [ready, loaded] = useState(false)
  useEffect(() => {
    get<Preset[]>(storage)
      .then((value) => {
        list(value || [])
        loaded(true)
      })
      .catch(() => report('Enable storage in this browser to use the library.'))
  }, [storage])
  const label = name.trim()
  const exists = items.some((p) => p.name === label)
  async function save(preset?: Preset, deleteName?: string) {
    const next = items.filter((item) => item.name !== (deleteName ?? preset?.name))
    if (preset) next.unshift(preset)
    await set(storage, next)
    list(next)
    confirm('')
    if (preset) apply(preset)
  }
  async function run(work: () => Promise<void>) {
    if (busy) return
    report('')
    working(true)
    lock(true)
    try {
      await work()
    } catch (e) {
      report(e instanceof Error ? e.message : 'Could not save this preset.')
    } finally {
      working(false)
      lock(false)
    }
  }
  const readyToSave = !!label && ready && !busy && (!reference || preview)
  function store(remote = false) {
    if (!readyToSave) return
    void run(async () => {
      let look: Look = reference ? preview! : current
      if (remote) {
        const { images } = await prepareImages(files, true)
        const response = await fetch('/api/styles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: apiKey, images }),
        })
        const data = await response.json()
        if (!response.ok) throw Error(data.message)
        look = { ...look, styleId: data.id }
      }
      await save({ ...look, name: label })
    })
  }
  return (
    <div className="library">
      <p>
        {reference
          ? 'Use 1–10 PNG, JPG or WebP images. Forma samples their colors and suggests a preset on this device for free.'
          : 'Save your current palette and illustration style for future prompts. Use an existing name to update a kit.'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          store()
        }}
      >
        {reference ? (
          <label className="reference-drop">
            <ImagePlus />
            {files.length ? files.length + ' selected · Change images' : 'Choose reference images'}
            <input
              type="file"
              multiple
              aria-label="Reference images"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                const chosen = Array.from(e.target.files || [])
                e.target.value = ''
                if (!chosen.length) return
                choose([])
                show(undefined)
                void run(async () => {
                  if (chosen.length > 10) throw Error('Choose up to 10 references.')
                  const { style, palette } = await prepareImages(chosen, false)
                  show({ style, palette })
                  choose(chosen)
                })
              }}
            />
          </label>
        ) : (
          <Sample look={current} />
        )}
        {reference && preview && <Sample look={preview} />}
        <input
          value={name}
          onChange={(e) => rename(e.target.value)}
          aria-label={reference ? 'Style name' : 'Kit name'}
          placeholder={reference ? 'Style name' : 'Kit name'}
          maxLength={48}
          required
          disabled={busy}
        />
        <button type="submit" disabled={!readyToSave} className="primary">
          {busy ? <LoaderCircle className="spin" /> : <Check />}
          {exists ? 'Update' : 'Save'} {reference ? 'local style' : 'brand kit'}
        </button>
      </form>
      {reference && (
        <details>
          <summary>Optional paid AI style</summary>
          <p>
            Creating an AI style uploads resized copies of the selected images to Recraft through
            this server and uses your API credits. Recraft stores the style. Only use images you
            have permission to upload.
          </p>
          {apiKey ? (
            <button
              className="secondary"
              disabled={!readyToSave || exists}
              onClick={() => store(true)}
            >
              {exists ? 'Choose a new name' : 'Create with Recraft · Uses credits'}
            </button>
          ) : (
            <button className="secondary" disabled={busy} onClick={connect}>
              Set up Recraft AI
            </button>
          )}
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      <h2>Saved on this device</h2>
      {!items.length && (
        <p>{reference ? 'Your saved styles will appear here.' : 'No brand kits yet.'}</p>
      )}
      {items.map((item) => (
        <div className="preset" key={item.name}>
          <button
            className="apply-kit"
            aria-label={'Apply ' + item.name}
            disabled={busy}
            onClick={() => apply(item)}
          >
            <b>{item.name}</b>
            <Sample look={item} />
          </button>
          {item.styleId && (
            <button
              className="icon"
              aria-label="Copy style ID"
              title="Copy Recraft style ID"
              onClick={() =>
                navigator.clipboard
                  .writeText(item.styleId!)
                  .then(() => report('Style ID copied.'))
                  .catch(() => report(item.styleId!))
              }
            >
              <Copy />
            </button>
          )}
          <button
            className="icon"
            aria-label={'Remove ' + item.name}
            disabled={busy}
            onClick={() => confirm(remove === item.name ? '' : item.name)}
          >
            <Trash2 />
          </button>
          {remove === item.name && (
            <div className="remove-preset">
              Remove this saved entry from this device?
              <button
                className="accent"
                disabled={busy}
                onClick={() => run(() => save(undefined, item.name))}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
