import { useEffect, useState } from 'react'
import { get, set, del, keys } from 'idb-keyval'
import { BookmarkPlus, FileUp, Plus, Trash2 } from 'lucide-react'
import { type Version, ratios, wrap, rect } from '../lib/art'
import { svgURL } from '../lib/files'
const prefix = 'forma:checkpoint:'
type Copy = { title: string; art: Version; id: string }
export function Projects({
  art,
  title,
  load,
  upload,
  ratio,
  palette,
}: {
  art: Version
  title: string
  load: (v: Version, name: string) => void
  upload: () => void
  ratio: string
  palette: string[]
}) {
  const [items, list] = useState<Copy[]>([])
  const [error, report] = useState('')
  const [name, rename] = useState(title)
  const [confirm, ask] = useState('')
  const [waiting, busy] = useState(true)
  async function refresh() {
    const ids = (await keys<string>()).filter((k) => typeof k === 'string' && k.startsWith(prefix))
    const saved = (await Promise.all(ids.map((id) => get<Copy>(id)))).filter((v): v is Copy => !!v)
    list(saved.sort((a, b) => b.id.localeCompare(a.id)))
  }
  async function save(change?: () => Promise<void>) {
    busy(true)
    try {
      await change?.()
      await refresh()
      report('')
      ask('')
    } catch {
      report('Browser storage unavailable or full. Export an SVG to keep your work.')
    } finally {
      busy(false)
    }
  }
  useEffect(() => {
    void save()
  }, [])
  function blank() {
    const [width, height] = ratios[ratio]
    load(
      {
        width,
        height,
        viewBox: '0 0 ' + width + ' ' + height,
        layers: [{ name: 'Paper', body: rect(palette[5], 0, 0, width, height) }],
        source: 'Canvas',
        style: 0,
        prompt: '',
        palette,
        ratio,
        time: Date.now(),
        hidden: [],
      },
      'Untitled',
    )
  }
  return (
    <>
      <div className="project-tools">
        <button className="secondary" onClick={upload}>
          <FileUp />
          Open SVG
        </button>
        <button className="secondary" onClick={blank}>
          <Plus />
          Blank canvas · {ratio}
        </button>
      </div>
      <h2>Save a copy</h2>
      <p>
        Keep a snapshot with all layers, including hidden ones. Copies stay in this browser,
        separate from undo history.
      </p>
      <form
        className="project-tools"
        onSubmit={(e) => {
          e.preventDefault()
          const id = prefix + Date.now()
          void save(() => set(id, { title: name.trim(), art, id }))
        }}
      >
        <input
          aria-label="Copy name"
          maxLength={64}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <button className="primary" disabled={waiting || !name.trim()}>
          <BookmarkPlus />
          Save copy
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {items.length > 0 && <h2>Saved artwork</h2>}
      <div className="versions collection">
        {items.map((v) => (
          <div key={v.id} className="snapshot">
            <button onClick={() => load({ ...v.art, time: Date.now() }, v.title)}>
              <img loading="lazy" alt="" src={svgURL(wrap(v.art, v.art.hidden))} />
              <b>{v.title}</b>
            </button>
            <button
              className="remove-copy"
              aria-label={'Delete ' + v.title}
              disabled={waiting}
              onClick={() => {
                if (confirm === v.id) void save(() => del(v.id))
                else ask(v.id)
              }}
            >
              {confirm === v.id ? 'Confirm delete' : <Trash2 />}
            </button>
          </div>
        ))}
      </div>
    </>
  )
}
