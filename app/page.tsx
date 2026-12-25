'use client'
import { useEffect, useRef, useState } from 'react'
import { get, set } from 'idb-keyval'
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  Dices,
  History,
  ImageUp,
  Layers,
  LoaderCircle,
  PenLine,
  Redo2,
  ScanLine,
  Shuffle,
  Sparkles,
  Undo2,
  X,
  KeyRound,
  Shapes,
  LockKeyhole,
  FileImage,
  SwatchBook,
  ImagePlus,
  FolderArchive,
  Pipette,
} from 'lucide-react'
import { examples, palettes, ratios, styles, wrap } from '../lib/art'
import type { Version, Drawing } from '../lib/art'
import { briefs, orchid, studio } from '../lib/studio'
import { Collection } from './collection'
import { LayoutGrid, GalleryHorizontalEnd } from 'lucide-react'
import { download, readVector, trace, svgURL } from '../lib/files'
import { Library } from './library'
import { Matches } from './matches'
import { PaletteEditor } from './palette'
import type { Preset } from '../lib/reference'
import { saveArchive, type Entry } from '../lib/batch'
import { generateWithBackup } from '../lib/providers'
import { SaveFile } from './save-file'
import { cloudResults } from '../lib/cloud-result'
import { Cloud } from './cloud'
import { Projects } from './projects'
import { CloudSun, FolderOpen, Save, CloudOff } from 'lucide-react'
import { Insert } from './insert'
import { Workspace } from './workspace'

const initial: Version = {
  ...studio(briefs[0][1], 0, '1:1', orchid, 0),
  prompt: briefs[0][1],
  palette: orchid,
  source: 'Local',
  time: 0,
  ratio: '1:1',
  style: 0,
  hidden: [],
}
const ratioLabels = ['Square', 'Landscape', 'Portrait', 'Widescreen', 'Story']
const thumbs = ['flat', 'line', 'duo', 'gradient', 'retro', 'mono']
type Panel =
  | 'Projects'
  | 'Cloud AI'
  | 'Insert'
  | 'Brand kits'
  | 'Reference styles'
  | 'Edit palette'
  | 'History'
  | 'Collection'
  | 'Variations'
  | 'Export'
  | 'Color palette'
  | 'Generation engine'
  | 'Help'
  | 'Rename project'
  | 'Aspect ratio'
  | ''
type Saved = { title: string; versions: Version[]; index: number }
const defaultProject: Saved = { title: 'Creative Flow', versions: [initial], index: 0 }
type Original = { file: File; time: number }
const originalsKey = 'forma:originals-v1'
const engineKey = 'forma:engine'
function saveImage(file: File) {
  const link = document.createElement('a')
  link.download = file.name
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
const storageKey = 'forma:studio-v1'
export default function Studio() {
  const [{ title, versions, index }, project] = useState(defaultProject)
  const art = versions[index]
  const [panel, open] = useState<Panel>('')
  const [settings, showSettings] = useState(true)
  const [isTrace, tab] = useState(false)
  const [prompt, setPrompt] = useState(initial.prompt)
  const [style, chooseStyle] = useState(0)
  const [palette, setPalette] = useState(initial.palette)
  const [ratio, setRatio] = useState('1:1')
  const [busy, load] = useState('')
  const [ready, init] = useState(false)
  const [saved, sync] = useState<boolean | null>(false)
  const [tolerance, setTolerance] = useState(37)
  const [usePalette, limitInks] = useState(false)
  const [seedText, fixSeed] = useState('')
  const job = useRef<AbortController | null>(null)
  const openSvg = useRef<HTMLInputElement>(null)
  const [imagePreview, originalSrc] = useState('')

  const [notice, notify] = useState('')
  const [base, setBase] = useState<'Local' | 'Free GPU'>('Free GPU')
  const [high, setHigh] = useState(false)
  const [backup, setBackup] = useState(true)
  const [cloudToken, setCloudToken] = useState('')
  const [prepared, prepare] = useState<File>()
  const [exportError, setExportError] = useState('')
  const [gpuError, showError] = useState('')
  const [incoming, showIncoming] = useState('')
  const [recovery, recover] = useState<File>()
  const [exact, lockInks] = useState(false)
  const [ai, setAI] = useState(false)
  const [key, setKey] = useState('')
  const [batch, queue] = useState<Entry[]>([])
  const [selected, selectFile] = useState(0)
  const file = batch[selected]?.file
  const [custom, customize] = useState<Preset>()
  const [pending, hold] = useState<Preset>()
  const [locked, lock] = useState(false)
  const [edited, mark] = useState(false)
  function applyPreset(preset: Preset) {
    if (preset.styleId && !key) {
      hold(preset)
      open('Generation engine')
      return
    }
    setPalette(preset.palette)
    chooseStyle(preset.style)
    customize(preset.styleId ? preset : undefined)
    tab(false)
    showSettings(true)
    open('')
    notify(preset.name + ' applied to the next illustration.')
  }
  const [preview, setPreview] = useState('')

  const [count, colors] = useState(12)
  const [detail, level] = useState(1)
  const [smooth, round] = useState(true)
  const [remove, strip] = useState(false)
  const [format, select] = useState('SVG')
  const [scale, resize] = useState(1)
  const [drag, over] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [comfy, connectComfy] = useState('')
  const [optimized, optimize] = useState(false)
  useEffect(() => {
    prepare(undefined)
    setExportError('')
  }, [panel, format, scale, optimized])
  const [choices, variants] = useState<Version[]>([])
  const [originals, cache] = useState<Original[]>([])
  function remember(items: Original[]) {
    cache(items)
    set(originalsKey, items).catch(() =>
      notify('Originals are only available this session. Download to keep them.'),
    )
  }
  const original = originals.find((o) => o.time === art.originId)
  useEffect(() => {
    if (!original) {
      originalSrc('')
      return
    }
    const url = URL.createObjectURL(original.file)
    originalSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [original])

  const mode = comfy ? 'ComfyUI' : ai ? 'Recraft AI' : base
  const direct = mode === 'Free GPU'
  function selectEngine(value: 'Local' | 'Free GPU') {
    customize(undefined)
    connectComfy('')
    setAI(false)
    setKey('')
    showError('')
    setBase(value)
    try {
      localStorage.setItem(engineKey, value)
    } catch {
      /* session only */
    }
    open('')
  }
  function restore(v: Version) {
    if (v.source === 'SVG') {
      setPalette(v.palette)
      return
    }
    if (v.source === 'Trace') {
      const match = batch.findIndex((entry) => entry.result?.traceId === v.traceId)
      if (match >= 0) selectFile(match)
      return
    }
    customize(undefined)
    mark(false)
    setPrompt(v.prompt)
    chooseStyle(v.style)
    setRatio(v.ratio)
    setPalette(v.palette)
  }
  function navigate(to: number) {
    if (!versions[to] || busy) return
    project({ title: versions[to].projectTitle || title, versions, index: to })
    restore(versions[to])
    if (versions[to].traceId) setTrace(versions[to])
    open('')
  }
  function commit(v: Version) {
    if (v.traceId) setTrace(v)
    append([v])
  }
  function setTrace(v: Version) {
    queue((items) =>
      items.map((item) => (item.result?.traceId === v.traceId ? { ...item, result: v } : item)),
    )
  }
  function append(results: Version[], name = title) {
    const old = versions
      .slice(0, index + 1)
      .map((v) => (v.projectTitle ? v : { ...v, projectTitle: title }))
    const list = [...old, ...results.map((v) => ({ ...v, projectTitle: name }))].slice(-24)
    project({ title: name, versions: list, index: list.length - 1 })
  }
  useEffect(() => {
    try {
      setBackup(localStorage.getItem('forma:horde') !== 'off')
      setHigh(localStorage.getItem('forma:detail') === 'high')
      if (localStorage.getItem(engineKey) === 'Local') setBase('Local')
    } catch {
      /* private browsing */
    }
    Promise.all([get<Saved>(storageKey), get<Original[]>(originalsKey).catch(() => undefined)])
      .then(([s, images]) => {
        if (images) cache(images)
        if (s?.versions[s.index]) {
          project(s)
          restore(s.versions[s.index])
        }
      })
      .catch(() => notify('Browser storage unavailable. Export to keep your work.'))
      .finally(() => init(true))
  }, [])
  useEffect(() => {
    if (!ready) return
    let current = true
    sync(false)
    set(storageKey, { title, versions, index })
      .then(() => {
        if (current) sync(true)
      })
      .catch(() => {
        if (current) {
          sync(null)
          notify('Could not save. Export your illustration to keep it.')
        }
      })
    return () => {
      current = false
    }
  }, [title, versions, index, ready])
  useEffect(() => {
    if (panel !== 'Generation engine') hold(undefined)
    if (panel) dialog.current?.showModal()
    else dialog.current?.close()
  }, [panel])
  useEffect(() => {
    const cancel = setTimeout(() => notify(''), 6000)
    return () => clearTimeout(cancel)
  }, [notice])
  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (panel || busy || !(e.ctrlKey || e.metaKey)) return
      if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        open('Projects')
        return
      }
      if (e.key === 'Enter' && !e.repeat) {
        e.preventDefault()
        void create()
        return
      }
      if (/INPUT|TEXTAREA/.test((e.target as Element).tagName)) return
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        navigate(index + (e.shiftKey ? 1 : -1))
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  function openDrawing(v: Version, name: string) {
    restore(v)
    tab(false)
    open('')
    append([v], name)
  }
  async function importVector(f: File) {
    if (busy || !ready) return
    load('Opening SVG')
    open('')
    try {
      if (/\.zip$/i.test(f.name)) {
        if (f.size > 40000000) throw Error('Choose a Forma ZIP under 40 MB.')
        const time = Date.now()
        const result = cloudResults(new Uint8Array(await f.arrayBuffer()))
        const data = result.map(({ name, svg, brief, seed }, i): Version => ({
          ...readVector(svg, 'Colab illustration'),
          source: 'AI',
          time: time + i,
          originId: time + i,
          seed,
          style,
          ratio,
          palette,
          prompt: name,
          hidden: [],
          ...brief,
        }))
        remember(
          [
            ...result.flatMap(({ original }, i) =>
              original ? [{ time: time + i, file: original }] : [],
            ),
            ...originals,
          ].slice(0, 4),
        )
        if (data.length === 1) openDrawing(data[0], 'Colab illustration')
        else {
          variants(data)
          open('Variations')
        }
        return
      }
      if (f.size > 18000000) throw Error('Choose an SVG under 18 MB.')
      const name = f.name.replace(/\.svg$/i, '').slice(0, 64) || 'Imported'
      const source = await f.text()
      const drawing = readVector(source, name)
      openDrawing(
        {
          ...drawing,
          source: 'SVG',
          time: Date.now(),
          style,
          ratio,
          palette,
          prompt: name,
          hidden: [],
        },
        name,
      )
      if (/<(?:image|text|style|use)\b|\sstyle=/i.test(source))
        notify('Opened SVG. Text, CSS, symbols and embedded images are skipped.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not read SVG.')
    } finally {
      load('')
    }
  }
  function upload() {
    openSvg.current?.click()
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (
        panel ||
        busy ||
        !ready ||
        !e.clipboardData?.files.length ||
        /INPUT|TEXTAREA/.test((e.target as Element).tagName)
      )
        return
      e.preventDefault()
      chooseFiles(e.clipboardData.files)
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  })
  function chooseFiles(input: FileList | null) {
    if (!input?.length || busy) return
    if (Array.from(input).some((f) => /\.(svg|zip)$/i.test(f.name) || f.type === 'image/svg+xml')) {
      if (input.length === 1) void importVector(input[0])
      else notify('Open one SVG at a time, separately from raster images.')
      return
    }
    if (input.length + batch.length > 20) {
      notify('Choose up to 20 images at a time.')
      return
    }
    const valid = Array.from(input).filter(
      (f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 20 * 1024 ** 2,
    )
    if (valid.length !== input.length)
      notify('Skipped unsupported files. Choose PNG, JPG or WebP up to 20 MB each.')
    if (!valid.length) return
    tab(true)
    showSettings(true)
    queue([...batch, ...valid.map((file) => ({ file }))])
    selectFile(batch.length)
  }
  function inspect(i: number) {
    selectFile(i)
    const entry = batch[i]
    if (entry.result) {
      const pos = versions.findLastIndex(
        (v) => v.traceId === entry.result?.traceId && v.time === entry.result?.time,
      )
      if (pos >= 0) navigate(pos)
      else append([entry.result])
    }
  }
  async function processBatch(signal: AbortSignal) {
    const completed: Version[] = []
    const entries = [...batch]
    const time = Date.now()
    for (const [i, entry] of entries.entries()) {
      load(entries.length > 1 ? 'Tracing ' + (i + 1) + ' of ' + entries.length : 'Tracing image')
      try {
        const drawing = await trace(entry.file, count, detail, remove, smooth, {
          signal,
          tolerance,
          palette: usePalette ? palette : undefined,
        })
        signal.throwIfAborted()
        const id = time + i
        const result: Version = {
          ...drawing,
          style,
          palette,
          ratio,
          time: id,
          traceId: id,
          prompt: entry.file.name,
          hidden: [],
          source: 'Trace',
        }
        entries[i] = { file: entry.file, result }
        completed.push(result)
      } catch (e) {
        signal.throwIfAborted()
        entries[i] = {
          file: entry.file,
          error:
            e instanceof Error
              ? e.message
              : 'Could not trace. Check the file, background and detail.',
        }
      }
      queue([...entries])
    }
    if (completed.length) {
      append(completed)
      selectFile(entries.findLastIndex((entry) => !!entry.result))
      if (window.innerWidth <= 730) window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    if (completed.length !== entries.length)
      notify(completed.length + ' of ' + entries.length + ' traced. Check the marked images.')
  }
  async function create(multiple = false) {
    if (!ready || busy || job.current) return
    if (!isTrace && (!prompt.trim() || (ai && !key))) {
      if (ai && !key) open('Generation engine')
      else notify('Add a prompt to generate an illustration.')
      return
    }
    if (isTrace && !file) {
      fileInput.current?.click()
      return
    }
    showError('')
    job.current = new AbortController()
    const { signal } = job.current
    load(
      isTrace
        ? 'Tracing image'
        : direct
          ? 'Requesting GPU'
          : comfy
            ? 'Generating with ComfyUI'
            : ai
              ? 'Generating with Recraft'
              : 'Creating illustration',
    )
    notify('')
    try {
      let drawing: Drawing & { originId?: number },
        active = palette
      if (isTrace) {
        await processBatch(signal)
        return
      } else {
        const seed = seedText && !ai ? Number(seedText) : Math.floor(Math.random() * 999999) + 1
        let model = 'Z-Image Turbo'
        async function vectorize(file: File) {
          load('Converting to paths')
          const url = URL.createObjectURL(file)
          showIncoming(url)
          try {
            const vector = await trace(file, 24, 2, false, true, {
              signal,
              gpu: direct,
              high: direct && high,
              palette: direct && exact ? palette : undefined,
            })
            signal.throwIfAborted()
            recover(undefined)
            return { ...vector, original: file }
          } catch (e) {
            recover(file)
            throw e
          } finally {
            showIncoming('')
            URL.revokeObjectURL(url)
          }
        }
        async function request(offset: number) {
          if (direct) {
            const result = await generateWithBackup(
              { prompt, style, ratio, palette, seed, high },
              signal,
              load,
              backup,
              cloudToken,
            )
            model = result.model
            return vectorize(result.image)
          }
          const res = await fetch(comfy ? '/api/comfy' : '/api/generate', {
            method: 'POST',
            signal,
            headers: {
              'Content-Type': 'application/json',
              ...(comfy ? { Authorization: 'Bearer ' + comfy } : {}),
            },
            body: JSON.stringify({
              prompt,
              ratio,
              style,
              palette,
              ai,
              key: ai ? key : undefined,
              styleId: ai ? custom?.styleId : undefined,
              seed: seed + offset,
            }),
          })
          if (comfy && res.ok) {
            const blob = await res.blob()
            const file = new File([blob], 'Forma-generation.' + blob.type.split('/')[1], {
              type: blob.type,
            })
            return vectorize(file)
          }
          if (!res.headers.get('content-type')?.includes('application/json'))
            throw Error(
              'Server returned an unexpected response. Check the connection and try again.',
            )
          const data = await res.json()
          signal.throwIfAborted()
          if (!res.ok) {
            throw Error(data.message)
          }
          return ai ? readVector(data.svg) : data
        }
        if (multiple && mode === 'Local') {
          const set = await Promise.all(
            [0, 1, 2, 3].map(async (i) => ({
              ...(await request(i)),
              seed: seed + i,
              prompt,
              style,
              ratio,
              source: 'Local',
              time: Date.now() + i,
              hidden: [],
            })),
          )
          variants(set)
          open('Variations')
          return
        }
        const { original: file, ...data } = await request(0)
        const originId = Date.now()
        if (file) remember([{ file, time: originId }, ...originals].slice(0, 4))
        drawing = file
          ? { ...data, seed, originId, ...(direct ? { model } : {}) }
          : ai
            ? data
            : { ...data, seed }
        active = data.palette || palette
        setPalette(active)
      }
      const time = direct && drawing.originId ? drawing.originId : Date.now()

      commit({
        ...drawing,
        prompt,
        style,
        palette: active,
        ratio,
        source: mode === 'Local' ? 'Local' : 'AI',
        hidden: [],
        time,
      })
      if (window.innerWidth <= 730) window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      if (signal.aborted)
        notify(
          !isTrace && mode !== 'Local'
            ? 'Stopped waiting. Submitted jobs may still run on the provider.'
            : 'Stopped.',
        )
      else if (direct && !isTrace)
        showError(err instanceof Error ? err.message : 'Cloud generation failed. Try again later.')
      else notify(err instanceof Error ? err.message : 'Could not generate. Please try again.')
    } finally {
      job.current = null
      load('')
    }
  }
  async function exportFile(previewOnly: boolean) {
    lock(true)
    setExportError('')
    try {
      const file = await download(art, title, format, scale, optimized, previewOnly)
      if (previewOnly || window.self !== window.top) prepare(file)
      else open('')
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Export failed. Try SVG.')
    } finally {
      lock(false)
    }
  }
  function nextPalette() {
    const options = Object.values(palettes)
    setPalette(
      options[(options.findIndex((p) => p.join() === palette.join()) + 1) % options.length],
    )
  }
  const chooseRatio = (value: string) => {
    setRatio(value)
    open('')
  }
  function chooseDesign(item: Version) {
    restore(item)
    tab(false)
    showSettings(true)
    open('')
    commit(item)
    if (window.innerWidth <= 730) window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const editProject = () => open('Rename project')
  const disabled = !!busy || !ready
  const ratioButton = (r: string) => (
    <>
      <span className="ratio-shape">
        <i
          style={{
            aspectRatio: r.replace(':', ' / '),
            width: ratios[r][0] >= ratios[r][1] ? 17 : undefined,
            height: ratios[r][0] < ratios[r][1] ? 17 : undefined,
          }}
        />
      </span>
      {r} <span className="muted">{ratioLabels[Object.keys(ratios).indexOf(r)]}</span>
    </>
  )
  return (
    <div
      className={'studio' + (settings ? '' : ' collapsed')}
      onDragOver={(e) => {
        if (
          (!panel || panel === 'Cloud AI' || panel === 'Projects') &&
          e.dataTransfer.types.includes('Files')
        ) {
          e.preventDefault()
          if (!panel) over(true)
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        over(false)
        if (!panel) chooseFiles(e.dataTransfer.files)
        else if (['Cloud AI', 'Projects'].includes(panel) && e.dataTransfer.files.length === 1)
          void importVector(e.dataTransfer.files[0])
      }}
    >
      <input
        hidden
        type="file"
        accept=".svg,.zip,image/svg+xml,application/zip"
        ref={openSvg}
        aria-label="Import SVG"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importVector(f)
          e.target.value = ''
        }}
      />
      <header>
        <button className="brand" title="Rename project" onClick={editProject}>
          <img src="/forma.svg" alt="" width="33" height="33" />
          Forma
        </button>
        <span className="divider" />
        <button className="title" title="Rename project" onClick={editProject}>
          <span>{title}</span>
          <PenLine size={15} />
        </button>
        <span
          className="saved"
          title={saved ? 'Saved on this device' : saved === null ? 'Save failed' : 'Saving locally'}
        >
          {saved ? <Save /> : saved === null ? <CloudOff /> : <LoaderCircle className="spin" />}
        </span>
        <div className="spacer" />
        <button
          className="history kits"
          aria-label="Projects"
          title="Projects"
          disabled={disabled}
          onClick={() => open('Projects')}
        >
          <FolderOpen />
          <span>Projects</span>
        </button>
        <button
          className="icon"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          disabled={!index || disabled}
          onClick={() => navigate(index - 1)}
        >
          <Undo2 />
        </button>
        <button
          className="icon"
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          disabled={index >= versions.length - 1 || disabled}
          onClick={() => navigate(index + 1)}
        >
          <Redo2 />
        </button>
        <span className="divider right" />
        <button
          className="history kits"
          title="Collection"
          aria-label="Collection"
          disabled={disabled}
          onClick={() => open('Collection')}
        >
          <LayoutGrid />
          <span>Collection</span>
        </button>
        <button
          className="history kits"
          title="Brand kits"
          aria-label="Brand kits"
          disabled={disabled}
          onClick={() => open('Brand kits')}
        >
          <SwatchBook />
          <span>Brand kits</span>
        </button>
        <button
          className="history"
          aria-label="History"
          disabled={disabled}
          onClick={() => open('History')}
        >
          <History />
          <span>History</span>
        </button>
        <button className="primary export" disabled={disabled} onClick={() => open('Export')}>
          <ArrowDownToLine size={17} />
          Export
          <ChevronDown size={15} />
        </button>
      </header>
      <aside>
        <div className="tabs">
          <button aria-pressed={!isTrace} onClick={() => tab(false)}>
            <Sparkles />
            Generate
          </button>
          <button aria-pressed={isTrace} onClick={() => tab(true)}>
            <ScanLine />
            Vectorize
          </button>
        </div>
        <div className="controls" inert={!!busy}>
          <input
            hidden
            multiple
            type="file"
            aria-label="Choose image"
            ref={fileInput}
            accept="image/png,image/webp,image/jpeg,image/svg+xml"
            onChange={(e) => {
              chooseFiles(e.target.files)
              e.target.value = ''
            }}
          />
          {isTrace ? (
            <>
              <section>
                <h2>
                  Source images{' '}
                  {batch.length > 0 && (
                    <button
                      className="accent"
                      disabled={disabled}
                      onClick={() => {
                        queue([])
                        selectFile(0)
                      }}
                    >
                      Clear all
                    </button>
                  )}
                </h2>
                <button
                  className={'drop' + (batch.length ? ' add-files' : '')}
                  disabled={disabled}
                  onClick={() => fileInput.current?.click()}
                >
                  <ImageUp size={batch.length ? 17 : 30} />
                  <strong>{batch.length ? 'Add images' : 'Upload or drop images'}</strong>
                  {!batch.length && <small>PNG, JPG, WebP · 20 MB each or one SVG</small>}
                </button>
                {batch.length === 1 && preview && (
                  <img className="source-preview" src={preview} alt="Source" />
                )}
                <div className="queue">
                  {batch.map(({ file, result, error }, i) => (
                    <div key={i} className="file">
                      <button
                        aria-pressed={i === selected}
                        disabled={disabled}
                        onClick={() => inspect(i)}
                        title={error || file.name}
                      >
                        {result ? <Check size={15} /> : <FileImage />}
                        <span>{file.name}</span>
                        {error && <b>Failed</b>}
                      </button>
                      <button
                        disabled={disabled}
                        aria-label={'Remove ' + file.name}
                        onClick={() => {
                          queue(batch.filter((_, j) => j !== i))
                          selectFile(
                            i < selected
                              ? selected - 1
                              : Math.max(0, Math.min(selected, batch.length - 2)),
                          )
                        }}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </div>
                {batch[selected]?.error && <p className="error">{batch[selected]?.error}</p>}
                {batch.length > 1 && batch.some((e) => e.result) && (
                  <button
                    className="secondary zip"
                    disabled={disabled}
                    onClick={() =>
                      saveArchive(
                        batch.map((item) =>
                          art.traceId && item.result?.traceId === art.traceId
                            ? { ...item, result: art }
                            : item,
                        ),
                      )
                    }
                  >
                    <FolderArchive />
                    Download SVGs (.zip)
                  </button>
                )}
              </section>
              <section>
                <h2>
                  <label htmlFor="count">Number of colors</label>
                  <span>{count}</span>
                </h2>
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={count}
                  id="count"
                  onChange={(e) => colors(+e.target.value)}
                />
              </section>
              <section>
                <h2>Detail</h2>
                <div className="tabs">
                  {['Low', 'Medium', 'High'].map((d, i) => (
                    <button key={d} aria-pressed={detail === i} onClick={() => level(i)}>
                      {d}
                    </button>
                  ))}
                </div>
              </section>
              <section className="options">
                {['Smooth curves', 'Remove background'].map((v, i) => (
                  <label key={v}>
                    {v}
                    <input
                      type="checkbox"
                      role="switch"
                      checked={i ? remove : smooth}
                      onChange={(e) => (i ? strip : round)(e.target.checked)}
                    />
                  </label>
                ))}
                {remove && (
                  <>
                    <h2>
                      <label htmlFor="tolerance">Edge tolerance</label>
                      <span>{tolerance}</span>
                    </h2>
                    <input
                      type="range"
                      min="1"
                      max="130"
                      value={tolerance}
                      id="tolerance"
                      onChange={(e) => setTolerance(+e.target.value)}
                    />
                    <small>Only connected areas touching the border will be removed.</small>
                  </>
                )}
                <label>
                  Match my palette
                  <input
                    type="checkbox"
                    role="switch"
                    checked={usePalette}
                    onChange={(e) => limitInks(e.target.checked)}
                  />
                </label>
                {usePalette && (
                  <button className="accent" onClick={() => open('Edit palette')}>
                    <span className="sample">
                      {palette.map((c, i) => (
                        <i key={i} style={{ background: c }} />
                      ))}
                    </span>
                    Edit palette
                  </button>
                )}
              </section>
              <small className="privacy">
                <LockKeyhole size={15} />
                Images are traced on this device.
              </small>
            </>
          ) : (
            <>
              <section>
                <h2>
                  <label htmlFor="prompt">Prompt</label>
                  <button
                    className="accent"
                    onClick={() => {
                      showError('')
                      mark(true)
                      setPrompt(examples[(examples.indexOf(prompt) + 1) % examples.length])
                    }}
                  >
                    <Dices size={16} />
                    Surprise me
                  </button>
                </h2>
                <div className="prompt">
                  <textarea
                    id="prompt"
                    maxLength={500}
                    rows={3}
                    value={prompt}
                    onChange={(e) => {
                      showError('')
                      mark(true)
                      setPrompt(e.target.value)
                    }}
                    placeholder="Describe your illustration…"
                  />
                  <div>
                    <button
                      className={direct ? 'engine active-engine' : 'engine'}
                      title="Choose a generation engine"
                      onClick={() => open('Generation engine')}
                    >
                      {direct ? (
                        <CloudSun size={15} />
                      ) : ai ? (
                        <KeyRound size={14} />
                      ) : (
                        <Shapes size={14} />
                      )}
                      {mode}
                      <ChevronDown size={13} />
                    </button>
                    {(direct || mode === 'Local') && (
                      <button
                        className="engine-switch"
                        title={direct ? 'Use built-in artwork' : 'Generate with Z-Image Turbo'}
                        onClick={() => selectEngine(direct ? 'Local' : 'Free GPU')}
                      >
                        {direct ? 'Local' : 'Free GPU'}
                      </button>
                    )}
                    <small>{prompt.length}/500</small>
                  </div>
                </div>
                {direct && (
                  <>
                    <div className="gpu-options">
                      <label>
                        <input
                          type="checkbox"
                          checked={high}
                          onChange={(e) => {
                            setHigh(e.target.checked)
                            try {
                              localStorage.setItem(
                                'forma:detail',
                                e.target.checked ? 'high' : 'normal',
                              )
                            } catch {}
                          }}
                        />
                        High detail
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={backup}
                          onChange={(e) => {
                            setBackup(e.target.checked)
                            try {
                              localStorage.setItem('forma:horde', e.target.checked ? 'on' : 'off')
                            } catch {}
                          }}
                        />
                        Auto backup
                      </label>
                    </div>
                    <small className="gpu-hint">
                      Prompts go to{' '}
                      <a
                        href="https://huggingface.co/spaces/Tongyi-MAI/Z-Image-Turbo"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Hugging Face
                      </a>{' '}
                      {cloudToken ? ' · Cloudflare enabled' : ''}
                      {backup ? ' · AI Horde backup may share images publicly.' : ' · Free quota'}
                    </small>
                  </>
                )}
                {direct && gpuError && (
                  <div role="alert" className="gpu-error">
                    {gpuError}
                    <button className="accent" onClick={() => open('Generation engine')}>
                      Choose engine
                    </button>
                  </div>
                )}
                {recovery && (
                  <button className="secondary" onClick={() => saveImage(recovery)}>
                    Download untraced image
                  </button>
                )}
                {edited && mode === 'Local' && <Matches prompt={prompt} />}
              </section>
              <section>
                <h2>
                  Style
                  <button className="accent" onClick={() => open('Reference styles')}>
                    <ImagePlus size={16} />
                    References
                  </button>
                </h2>
                {custom && (
                  <button className="active-style" onClick={() => customize(undefined)}>
                    {custom.name}
                    <X size={14} />
                  </button>
                )}
                <div className="styles">
                  {styles.map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={!custom && style === i}
                      onClick={() => {
                        customize(undefined)
                        chooseStyle(i)
                      }}
                    >
                      <div>
                        <img src={'/' + thumbs[i] + '.svg'} alt="" />
                        {!custom && style === i && (
                          <i>
                            <Check size={12} strokeWidth={3} />
                          </i>
                        )}
                      </div>
                      {name}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h2>
                  Color palette
                  <button className="accent edit-palette" onClick={() => open('Edit palette')}>
                    <Pipette size={14} />
                    Edit
                  </button>
                  <button
                    title="Shuffle palette"
                    aria-label="Shuffle palette"
                    className="shuffle"
                    onClick={nextPalette}
                  >
                    <Shuffle size={16} />
                  </button>
                </h2>
                <div className="swatches">
                  {palette.map((color, i) => (
                    <label key={i} style={{ background: color }} title={'Edit ' + color}>
                      <input
                        type="color"
                        aria-label={'Color ' + (i + 1)}
                        value={color}
                        onChange={(e) =>
                          setPalette(palette.map((c, j) => (j === i ? e.target.value : c)))
                        }
                      />
                    </label>
                  ))}
                  <button aria-label="Choose color palette" onClick={() => open('Color palette')}>
                    <ChevronDown size={17} />
                  </button>
                </div>
              </section>
              <section>
                <h2>Aspect ratio</h2>
                <button className="select" onClick={() => open('Aspect ratio')}>
                  {ratioButton(ratio)}
                  <ChevronDown size={16} />
                </button>
              </section>
            </>
          )}
        </div>
        <div className="bottom">
          {busy && job.current && (
            <button
              className="variations"
              title="Cancel"
              aria-label="Cancel"
              onClick={() => job.current?.abort()}
            >
              <X />
            </button>
          )}
          {!busy && !isTrace && mode === 'Local' && (
            <button
              className="variations"
              disabled={disabled}
              onClick={() => create(true)}
              aria-label="Generate four variations"
              title="Generate four variations"
            >
              <GalleryHorizontalEnd size={19} />4
            </button>
          )}
          <button
            className="primary action"
            title="Ctrl / ⌘ + Enter"
            disabled={disabled}
            onClick={() => create()}
          >
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                {busy}…
              </>
            ) : isTrace ? (
              <>
                <ScanLine />
                {batch.length > 1 ? 'Vectorize ' + batch.length + ' images' : 'Vectorize image'}
              </>
            ) : (
              <>
                <Sparkles />
                {direct ? 'Generate illustration' : ai ? 'Generate · Uses credits' : 'Generate'}
              </>
            )}
          </button>
        </div>
      </aside>
      <Workspace
        incoming={incoming}
        insert={() => open('Insert')}
        palette={palette}
        original={
          original && original.time === art.originId
            ? imagePreview
            : art.traceId && art.traceId === batch[selected]?.result?.traceId
              ? preview
              : ''
        }
        art={art}
        commit={commit}
        help={() => open('Help')}
        busy={disabled}
        toggle={() => showSettings(!settings)}
        settings={settings}
      />
      {notice && (
        <div role="status" className="notice">
          {notice}
          <button aria-label="Dismiss" onClick={() => notify('')}>
            <X />
          </button>
        </div>
      )}
      {drag && (
        <div className="drag" onDragLeave={() => over(false)}>
          Drop an image, SVG or Colab ZIP
        </div>
      )}
      <dialog
        ref={dialog}
        aria-label={panel}
        onCancel={(e) => {
          if (locked) e.preventDefault()
          else open('')
        }}
        className={
          ['Projects', 'History', 'Variations', 'Collection'].includes(panel) ? 'wide' : ''
        }
        onClick={(e) => {
          if (!locked && e.target === dialog.current) open('')
        }}
      >
        <div className="content">
          <h1>
            {panel}
            <button disabled={locked} aria-label="Close" className="icon" onClick={() => open('')}>
              <X />
            </button>
          </h1>
          {panel === 'Projects' && (
            <Projects
              art={art}
              title={title}
              upload={upload}
              load={openDrawing}
              palette={palette}
              ratio={ratio}
            />
          )}
          {panel === 'Cloud AI' && (
            <Cloud
              prompt={prompt}
              style={style}
              ratio={ratio}
              palette={palette}
              seed={seedText ? Number(seedText) : -1}
              upload={upload}
            />
          )}
          {panel === 'Insert' && (
            <Insert
              art={art}
              palette={palette}
              add={(v) => {
                commit(v)
                open('')
              }}
            />
          )}
          {(panel === 'Brand kits' || panel === 'Reference styles') && (
            <Library
              mode={panel}
              current={{ palette, style, styleId: custom?.styleId }}
              apply={applyPreset}
              apiKey={key}
              connect={() => open('Generation engine')}
              lock={lock}
            />
          )}
          {panel === 'Edit palette' && (
            <PaletteEditor
              colors={palette}
              apply={(p, save) => {
                setPalette(p)
                open(save ? 'Brand kits' : '')
              }}
            />
          )}
          {panel === 'Rename project' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const name = String(new FormData(e.currentTarget).get('title')).trim()
                if (name) {
                  project({
                    title: name,
                    versions: versions.map((v, i) =>
                      i === index ? { ...v, projectTitle: name } : v,
                    ),
                    index,
                  })
                  open('')
                }
              }}
            >
              <input
                aria-label="Project name"
                name="title"
                autoFocus
                maxLength={64}
                defaultValue={title}
                required
              />
              <button className="primary">Save name</button>
            </form>
          )}
          {panel === 'Collection' && (
            <Collection palette={palette} style={style} ratio={ratio} choose={chooseDesign} />
          )}
          {panel === 'Variations' && (
            <>
              <p>Choose a version to edit. The palette and style stay the same.</p>
              <div className="versions alternatives">
                {choices.map((v, i) => (
                  <button key={i} onClick={() => chooseDesign(v)}>
                    <img src={svgURL(wrap(v))} alt="" />
                    <b>Option {i + 1}</b>
                  </button>
                ))}
              </div>
              <button
                className="primary"
                onClick={() =>
                  saveArchive(
                    choices.map((result, i) => ({
                      file: new File([], 'Variation ' + (i + 1)),
                      result,
                    })),
                  )
                }
              >
                Download all SVGs
              </button>
            </>
          )}
          {panel === 'History' && (
            <>
              <p>
                Up to 24 versions on this device. Continuing from an earlier version replaces later
                changes.
              </p>
              <div className="versions">
                {versions
                  .map((v, i) => (
                    <button key={i} aria-pressed={index === i} onClick={() => navigate(i)}>
                      <img src={svgURL(wrap(v, v.hidden))} alt="" />
                      <b>{v.prompt || v.projectTitle || 'Canvas'}</b>
                      <small>
                        {v.time
                          ? v.source +
                            ' · ' +
                            new Date(v.time).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Starter artwork'}
                      </small>
                    </button>
                  ))
                  .reverse()}
              </div>
            </>
          )}
          {panel === 'Export' && (
            <>
              <div className="summary">
                <img src={svgURL(wrap(art, art.hidden))} alt="" />
                <div>
                  <b>{title}</b>
                  <small>
                    {art.width} × {art.height} px
                  </small>
                </div>
              </div>
              {original && (
                <p>
                  These formats export the editable vector. For the full original, use Download
                  original AI image below.
                </p>
              )}
              <h2>File format</h2>
              <div className="tabs">
                {['SVG', 'PNG', 'JPG', 'WebP', 'PDF'].map((f) => (
                  <button key={f} aria-pressed={format === f} onClick={() => select(f)}>
                    {f}
                  </button>
                ))}
              </div>
              {format === 'SVG' && (
                <label className="opt">
                  <input
                    type="checkbox"
                    checked={optimized}
                    onChange={(e) => optimize(e.target.checked)}
                  />{' '}
                  Optimize SVG for web
                </label>
              )}
              {format === 'PDF' ? (
                <p>
                  Single-page vector PDF for print and layout. Inspect complex gradients and masks
                  before printing.
                </p>
              ) : format === 'SVG' ? (
                <p>
                  Editable vector paths for Illustrator, Figma and Inkscape. Open in Illustrator to
                  save a native .ai file.
                </p>
              ) : (
                <>
                  <p>
                    {format !== 'JPG'
                      ? 'Preserves transparent areas.'
                      : 'White background for transparent areas.'}
                  </p>
                  <h2>
                    Image scale · {Math.max(1, Math.round(art.width * scale))} ×{' '}
                    {Math.max(1, Math.round(art.height * scale))}
                  </h2>
                  <div className="tabs">
                    {[0.25, 0.5, 1, 2, 4].map((s) => (
                      <button key={s} aria-pressed={scale === s} onClick={() => resize(s)}>
                        {s}×
                      </button>
                    ))}
                  </div>
                </>
              )}
              <button className="primary" disabled={locked} onClick={() => exportFile(false)}>
                <ArrowDownToLine />
                {locked ? 'Preparing…' : 'Download ' + format}
              </button>
              {original && art.originId === original.time && (
                <button
                  className="secondary"
                  disabled={locked}
                  onClick={() => {
                    saveImage(original.file)
                    prepare(original.file)
                  }}
                >
                  Download original AI image
                </button>
              )}
              <button className="secondary" disabled={locked} onClick={() => exportFile(true)}>
                Preview &amp; save {format}
              </button>
              {exportError && <p role="alert">{exportError}</p>}
              {prepared && <SaveFile file={prepared} />}
              {format === 'SVG' && (
                <button
                  className="secondary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(wrap(art, art.hidden))
                      open('')
                      notify('SVG copied to clipboard.')
                    } catch {
                      prepare(
                        new File([wrap(art, art.hidden)], 'Forma.svg', { type: 'image/svg+xml' }),
                      )
                    }
                  }}
                >
                  Copy SVG code
                </button>
              )}
            </>
          )}
          {panel === 'Color palette' &&
            Object.entries(palettes).map(([name, p]) => (
              <button
                key={name}
                className="choice"
                onClick={() => {
                  setPalette(p)
                  open('')
                }}
              >
                <span className="sample">
                  {p.map((c) => (
                    <i style={{ background: c }} key={c} />
                  ))}
                </span>
                {name}
                {palette.join() === p.join() && <Check />}
              </button>
            ))}
          {panel === 'Aspect ratio' &&
            Object.keys(ratios).map((r) => (
              <button className="choice" key={r} onClick={() => chooseRatio(r)}>
                {ratioButton(r)}
                {r === ratio && <Check />}
              </button>
            ))}
          {panel === 'Generation engine' && (
            <>
              <button className="choice" onClick={() => selectEngine('Free GPU')}>
                <CloudSun />
                Free GPU{direct && <Check />}
              </button>
              <p>
                Generate directly with Z-Image Turbo on Hugging Face ZeroGPU. Your browser sends the
                prompt, style, color guidance, dimensions and seed. Avoid private information. High
                detail uses more free quota for up to 2048 px. If capacity runs out, Auto backup
                sends the brief to volunteer AI Horde workers at standard resolution. Anonymous
                results may be shared with public datasets. Avoid private prompts. Queues can take
                many minutes.
              </p>
              <label className="opt">
                <input
                  type="checkbox"
                  checked={exact}
                  onChange={(e) => lockInks(e.target.checked)}
                />
                Limit the GPU vector to my six colors
              </label>
              <details className="comfy">
                <summary>Optional Cloudflare Workers Free</summary>
                <p>
                  Only for a server configured with a Workers Free account. Enter your Forma access
                  token to try FLUX Schnell before AI Horde on quota errors. Leave blank to skip.
                  Never enter a Cloudflare API key here.
                </p>
                <input
                  className="field"
                  aria-label="Cloudflare fallback access token"
                  type="password"
                  autoComplete="off"
                  value={cloudToken}
                  onChange={(e) => setCloudToken(e.target.value.trim())}
                />
              </details>
              <button className="choice" onClick={() => selectEngine('Local')}>
                <Shapes />
                Local{mode === 'Local' && <Check />}
              </button>
              <p>
                Free, template-based scenes and up to three matching objects. Try a lighthouse,
                mountain cabin, cat, camera or rocket. Prompts go to this app’s server.
              </p>
              <button className="secondary" onClick={() => open('Cloud AI')}>
                <CloudSun />
                Colab AI
              </button>
              <details className="comfy">
                <summary>Reproducible seed {seedText && '· ' + seedText}</summary>
                <p>
                  Free GPU, Local and ComfyUI. Leave blank for random variations.
                  {art.seed !== undefined ? ' Current seed ' + art.seed + '.' : ''}
                </p>
                <input
                  className="field"
                  aria-label="Seed"
                  inputMode="numeric"
                  value={seedText}
                  placeholder="Random"
                  onChange={(e) => {
                    if (/^\d{0,10}$/.test(e.target.value) && Number(e.target.value) <= 4294967295)
                      fixSeed(e.target.value)
                  }}
                />
                {art.seed !== undefined && (
                  <button className="secondary" onClick={() => fixSeed(String(art.seed))}>
                    Reuse current seed
                  </button>
                )}
              </details>
              <details className="comfy" open={!!comfy}>
                <summary>ComfyUI · Self-hosted AI</summary>
                <p>
                  Use a model on your own computer or GPU server. Your prompt goes to the server
                  configured in Forma. Remote compute may cost money. The result is automatically
                  traced.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const value = String(new FormData(e.currentTarget).get('token')).trim()
                    if (!value) return
                    showError('')
                    connectComfy(value)
                    setAI(false)
                    setKey('')
                    customize(undefined)
                    open('')
                  }}
                >
                  <input
                    aria-label="Forma access token"
                    name="token"
                    type="password"
                    autoComplete="off"
                    placeholder="Forma access token"
                    required
                    defaultValue={comfy}
                  />
                  <button className="primary">Use ComfyUI</button>
                </form>
              </details>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  connectComfy('')
                  setKey(String(new FormData(e.currentTarget).get('key')).trim())
                  if (pending) {
                    setPalette(pending.palette)
                    chooseStyle(pending.style)
                    customize(pending)
                    tab(false)
                    showSettings(true)
                    hold(undefined)
                  }
                  showError('')
                  setAI(true)
                  open('')
                }}
              >
                <h2>Recraft AI {ai && <Check />}</h2>
                {pending && <p>Connect to use {pending.name}.</p>}
                <p>
                  For open-ended prompts. Generate sends your API key and prompt through this server
                  to Recraft and uses paid API credits. Use only on a trusted server. The key stays
                  in memory until reload or switching to Local.
                </p>
                <input
                  required
                  name="key"
                  aria-label="Recraft API key"
                  autoComplete="off"
                  type="password"
                  defaultValue={key}
                  placeholder="Recraft API key"
                />
                <button className="primary">Use Recraft AI</button>
              </form>
            </>
          )}
          {panel === 'Help' && (
            <>
              <h2>Generate</h2>
              <p>
                Try Surprise me, choose a style and colors, then press Generate or Ctrl / ⌘ + Enter.
                Free GPU sends your prompt to Hugging Face and returns an original image plus
                editable paths. Local matches a built-in library. Switch engines below the prompt.
                Colab is optional.
              </p>
              <h2>Personalize</h2>
              <p>
                Choose Edit beside Color palette to enter hex codes. Brand kits store styles and
                palettes. References samples colors from your own images.
              </p>
              <h2>Vectorize</h2>
              <p>
                Drop up to 20 PNG, JPG or WebP files onto the workspace. Click each result to
                inspect it or download all successful SVGs in a ZIP. Choose more colors for photos
                or fewer for bold, graphic shapes.
              </p>
              <h2>
                <Layers />
                Edit your artwork
              </h2>
              <p>
                Choose Edit paths and drag the square anchors and round curve handles. Open Layers
                to hide objects or recolor the current illustration. Drag with the hand tool to pan.
                Use Ctrl / ⌘ + Z to undo. History is stored only in this browser.
              </p>
              <h2>Export</h2>
              <p>
                Download an SVG for editable paths, PNG for transparency, or JPG for a smaller
                image.
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  )
}
