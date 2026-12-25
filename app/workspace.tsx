import { Placement } from './placement'
import { applyInks, recolor } from '../lib/elements'
import { SlidersHorizontal, Shapes, PaintBucket } from 'lucide-react'
import { useState, useRef, useEffect, useMemo } from 'react'
import {
  CircleHelp,
  Spline,
  Eye,
  EyeOff,
  Hand,
  Layers,
  Maximize,
  Minus,
  MousePointer2,
  PanelLeft,
  Plus,
  X,
} from 'lucide-react'
import { PathEditor } from './path-editor'
import { wrap } from '../lib/art'
import type { Version } from '../lib/art'
import { svgURL } from '../lib/files'

type Props = {
  insert: () => void
  palette: string[]
  incoming: string
  original: string
  art: Version
  commit: (v: Version) => void
  help: () => void
  busy: boolean
  toggle: () => void
  settings: boolean
}
export function Workspace({
  insert,
  palette,
  incoming,
  original,
  art,
  commit,
  help,
  busy,
  toggle,
  settings,
}: Props) {
  const [editing, edit] = useState(false)
  useEffect(() => {
    if (busy) {
      edit(false)
      layers(false)
    }
  }, [busy])
  const [show, layers] = useState(false)
  const [before, compare] = useState(false)
  useEffect(() => {
    compare(!!original && !!art.model && art.originId === art.time)
  }, [art, original])
  const [move, pan] = useState(false)
  const [baseline, measure] = useState(0.58)
  const [zoom, scale] = useState<number | null>(null)
  const [pos, offset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const boundary = useRef<HTMLDivElement>(null)
  const [target, place] = useState<number>()
  const [draft, preview] = useState<Version>()
  useEffect(() => {
    place(undefined)
    preview(undefined)
  }, [art, show])
  const drawing = useMemo(() => wrap(draft || art, art.hidden), [art, draft])
  const source = useMemo(() => svgURL(drawing), [drawing])
  const inks = useMemo(
    () =>
      [
        ...new Set(
          Array.from(drawing.matchAll(/(?:fill|stroke|stop-color)="(#[a-f\d]{6})"/gi), (m) => m[1]),
        ),
      ].slice(0, 48),
    [drawing],
  )
  const { width, height } = art
  const actual = zoom ?? baseline
  function fit() {
    scale(null)
    offset({ x: 0, y: 0 })
  }
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      measure(Math.min(e.contentRect.width / width, e.contentRect.height / height)),
    )
    observer.observe(boundary.current!)
    return () => observer.disconnect()
  }, [width, height])
  useEffect(() => {
    fit()
  }, [art.width, art.height, art.prompt])
  function adjust(factor: number) {
    scale(Math.max(baseline / 4, Math.min(baseline * 8, actual * factor)))
  }
  function changeColor(from: string, to: string) {
    if (from === to) return
    commit(recolor(art, (c) => (c === from ? to : c)))
  }
  function toggleLayer(i: number) {
    commit({
      ...art,
      time: Date.now(),
      hidden: art.hidden.includes(i)
        ? art.hidden.filter((value) => value !== i)
        : [...art.hidden, i],
    })
  }
  return (
    <main>
      <div
        className={'stage' + (move ? ' move' : '')}
        onPointerDown={(e) => {
          if (move || e.button === 1) {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
          } else if (!before && (e.target as Element).tagName === 'IMG') layers(true)
          else layers(false)
        }}
        onPointerMove={(e) => {
          if (drag.current) offset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onWheel={(e) => {
          if (!e.ctrlKey && !e.metaKey) adjust(e.deltaY > 0 ? 0.92 : 1.08)
        }}
      >
        <div className={original || editing ? 'boundary comparing' : 'boundary'} ref={boundary}>
          {incoming ? (
            <img
              className="incoming"
              src={incoming}
              alt="Generated image being converted to editable paths"
            />
          ) : (
            <div
              className="artboard"
              style={{
                width: actual * width,
                height: actual * height,
                transform: 'translate(' + pos.x + 'px,' + pos.y + 'px)',
              }}
            >
              <div className="caption">
                <span>
                  {before && original
                    ? art.model || 'Original image'
                    : art.model
                      ? 'Editable vector'
                      : 'Artboard 1'}
                </span>
                <span>
                  {width} × {height}
                </span>
              </div>
              {editing && (
                <PathEditor
                  key={art.prompt + art.width + art.height}
                  art={art}
                  commit={commit}
                  close={() => edit(false)}
                  zoom={actual}
                />
              )}
              <img
                draggable="false"
                src={before && original ? original : source}
                alt={art.prompt}
              />
            </div>
          )}
        </div>
      </div>
      <button
        className="floating collapse"
        aria-label={settings ? 'Hide sidebar' : 'Show sidebar'}
        title={settings ? 'Hide sidebar' : 'Show sidebar'}
        onClick={toggle}
      >
        <PanelLeft />
      </button>
      {original && !editing && !incoming && (
        <div className="floating compare">
          <button
            aria-pressed={before}
            onClick={() => {
              layers(false)
              compare(true)
            }}
          >
            Original
          </button>
          <button aria-pressed={!before} onClick={() => compare(false)}>
            Vector
          </button>
        </div>
      )}
      <button
        className="floating insert"
        disabled={busy}
        onClick={() => {
          compare(false)
          edit(false)
          layers(false)
          insert()
        }}
        aria-label="Insert"
        title="Insert text or a shape"
      >
        <Shapes />
        <span>Insert</span>
      </button>
      <button
        aria-label="Layers"
        disabled={busy}
        className="floating layers"
        aria-pressed={show}
        onClick={() => {
          compare(false)
          edit(false)
          layers(!show)
        }}
      >
        <Layers size={17} />
        Layers
      </button>
      {show && (
        <div className="panel floating">
          {target !== undefined && art.layers[target] ? (
            <Placement
              art={art}
              i={target}
              commit={commit}
              close={() => place(undefined)}
              preview={preview}
            />
          ) : (
            <>
              <h2>
                Layers
                <button aria-label="Close layers" onClick={() => layers(false)}>
                  <X size={17} />
                </button>
              </h2>
              <div className="layerlist">
                {art.layers
                  .map((l, i) => {
                    const hidden = art.hidden.includes(i)
                    return (
                      <div className="layer-options" key={i}>
                        <button
                          className="adjust"
                          disabled={hidden || busy}
                          title={'Transform ' + l.name}
                          aria-label={'Transform ' + l.name}
                          onClick={() => place(i)}
                        >
                          <SlidersHorizontal size={15} />
                        </button>
                        <button
                          disabled={
                            busy || (!hidden && art.hidden.length === art.layers.length - 1)
                          }
                          onClick={() => toggleLayer(i)}
                          aria-label={(hidden ? 'Show ' : 'Hide ') + l.name}
                        >
                          <img alt="" src={svgURL(wrap({ ...art, layers: [l] }))} />
                          <span>{l.name}</span>
                          {hidden ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    )
                  })
                  .reverse()}
              </div>
              <h2>Recolor artwork</h2>
              <button
                className="secondary map-colors"
                disabled={busy}
                onClick={() => commit(applyInks(art, palette))}
              >
                <PaintBucket />
                Match my palette
              </button>
              <div className="inks">
                {inks.map((c) => (
                  <label key={c} title={c} style={{ background: c }}>
                    <input
                      type="color"
                      aria-label={'Replace ' + c}
                      disabled={busy}
                      defaultValue={c}
                      ref={(node) => {
                        if (node) node.onchange = () => changeColor(c, node.value)
                      }}
                    />
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <div className="floating toolbar">
        <button
          aria-label="Select artwork"
          title="Select artwork to open layers"
          onClick={() => {
            edit(false)
            pan(false)
          }}
          aria-pressed={!move && !editing}
        >
          <MousePointer2 fill={move ? 'none' : 'currentColor'} />
        </button>
        <button
          aria-label="Edit paths"
          disabled={busy}
          title="Edit paths"
          aria-pressed={editing}
          onClick={() => {
            pan(false)
            compare(false)
            layers(false)
            edit(!editing)
          }}
        >
          <Spline />
        </button>
        <button
          aria-label="Pan"
          title="Pan"
          onClick={() => {
            edit(false)
            pan(true)
          }}
          aria-pressed={move}
        >
          <Hand />
        </button>
        <i className="divider" />
        <button title="Zoom out" aria-label="Zoom out" onClick={() => adjust(0.8)}>
          <Minus />
        </button>
        <button
          className="zoom"
          title="Actual size"
          onClick={() => {
            scale(1)
            offset({ x: 0, y: 0 })
          }}
        >
          {Math.round(actual * 100)}%
        </button>
        <button title="Zoom in" aria-label="Zoom in" onClick={() => adjust(1.25)}>
          <Plus />
        </button>
        <i className="divider" />
        <button title="Fit to screen" aria-label="Fit to screen" onClick={fit}>
          <Maximize />
        </button>
      </div>
      <button className="floating help" title="Help" aria-label="Help" onClick={help}>
        <CircleHelp size={19} />
      </button>
    </main>
  )
}
