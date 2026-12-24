import test from 'node:test'
import assert from 'node:assert/strict'
import { compose, identify } from '../lib/local.ts'
import { examples, palettes, wrap, styles, ratios } from '../lib/art.ts'
import { POST } from '../app/api/generate/route.ts'

const options = { prompt: examples[0], style: 0, ratio: '1:1', palette: palettes.Coast, seed: 0 }
const request = (patch = {}) =>
  new Request('http://localhost/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...options, ...patch }),
  })

test('all starter prompts produce scalable artwork without any external images', () => {
  for (const [i, prompt] of examples.entries()) {
    const ratio = Object.keys(ratios)[i % 5]
    const result = compose(prompt, i % styles.length, ratio, palettes.Coast, 12)
    assert.ok(result, prompt)
    assert.deepEqual([result.width, result.height], ratios[ratio])
    const svg = wrap(result)
    assert.match(svg, /<path /)
    assert.doesNotMatch(svg, /<image|<script|NaN|undefined|Infinity/)
  }
})
test('fixed seeds reproduce the same SVG, including after hiding a layer', () => {
  const generate = (n) => compose(examples[0], 0, '1:1', palettes.Coast, n)
  const a = generate(4)
  const index = a.layers.findIndex((l) => l.name === 'Lighthouse')
  assert.ok(index >= 0)
  assert.equal(wrap(a), wrap(generate(4)))
  assert.notEqual(wrap(a), wrap(generate(7)))
  assert.doesNotMatch(wrap(a, [index]), /<title>Lighthouse/)
  assert.match(wrap(a), /<title>Lighthouse/)
})
test('composes objects with scene keywords and preserves creator credit', () => {
  assert.deepEqual(identify('a dragon flying over mountains'), { scene: true, names: ['dragon'] })
  const drawing = compose('A flamingo by the ocean', 0, '1:1', palettes.Lilac, 42)
  assert.match(wrap(drawing), /Microsoft Corporation/)
  assert.doesNotMatch(wrap(drawing), /Sailboat/)
  assert.equal(compose('fzzbzz', 0, '1:1', palettes.Coast, 42), null)
})
test('local mode, unmatched prompts, invalid parameters and missing API key', async () => {
  assert.equal((await POST(request())).status, 200)
  assert.equal((await POST(request({ prompt: 'hzzxhzz' }))).status, 422)
  for (const invalid of [
    { prompt: '' },
    { prompt: 'x'.repeat(501) },
    { palette: ['<script>'] },
    { ratio: '__proto__' },
    { style: -1 },
    { ai: true },
  ]) {
    assert.equal((await POST(request(invalid))).status, 400)
  }
})
test('Recraft proxy requests native vectors and decodes base64 without returning credentials', async (t) => {
  const svg = '<svg viewBox="0 0 10 10"><path d="M1 1H2V3Z"/></svg>'
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ data: [{ b64_json: Buffer.from(svg).toString('base64') }] }),
  )
  const res = await POST(request({ ai: true, key: 'test-only', ratio: '4:3' }))
  const [endpoint, params] = mock.mock.calls[0].arguments
  assert.equal(endpoint, 'https://external.api.recraft.ai/v1/images/generations')
  assert.equal(params.headers.Authorization, 'Bearer test-only')
  const body = JSON.parse(params.body)
  assert.equal(body.model, 'recraftv3_vector')
  assert.equal(body.size, '1365x1024')
  assert.equal(body.response_format, 'b64_json')
  assert.deepEqual(body.controls.colors[0].rgb, [16, 41, 66])
  assert.deepEqual(await res.json(), { svg })
})
test('provider errors do not expose sensitive details', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('secret', { status: 401 }))
  const res = await POST(request({ ai: true, key: 'secret' }))
  assert.equal(res.status, 502)
  assert.doesNotMatch(await res.text(), /secret/)
})

import { parseHex, sampleReference } from '../lib/reference.ts'
import { commands, moved, pathData } from '../lib/geometry.ts'
import { zipResults } from '../lib/batch.ts'
import { unzipSync, strFromU8 } from 'fflate'
import { POST as createStyle } from '../app/api/styles/route.ts'

test('fresh prompts work without references and a custom palette recolors the subject', () => {
  for (const prompt of [
    'A robot under the stars',
    'A dragon flying over a forest',
    'A bicycle beside a coffee cup',
    'A train and a hot air balloon',
    'A volcano at night',
  ]) {
    const local = compose(prompt, 0, '1:1', palettes.Coast, 90)
    const custom = compose(prompt, 0, '1:1', palettes.Grove, 90)
    assert.ok(local, prompt)
    assert.notEqual(local.layers.at(-1).body, custom.layers.at(-1).body)
  }
})
test('hex parsing and transparent reference handling', () => {
  assert.equal(parseHex(' #3bA '), '#33bbaa')
  assert.equal(parseHex('a1b2c3'), '#a1b2c3')
  assert.equal(parseHex('#ffffoo'), '')
  assert.throws(() => sampleReference([new Uint8ClampedArray([1, 2, 3, 0])]))
  const ref = sampleReference([
    new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 8, 2, 200, 0]),
  ])
  assert.equal(ref.palette.length, 6)
  assert.equal(ref.palette[0], '#000000')
  assert.equal(ref.palette.at(-1), '#ffffff')
  assert.equal(ref.style, 5)
})
test('path edits handle relative segments, shorthand curves and arcs', () => {
  const input = commands('m1 5h20v11q2 5 3 6t3 6a10 10 0 0 1 10 10z')
  assert.equal(input[2].type, 'L')
  assert.deepEqual(input[2].coords, [21, 16])
  assert.equal(input[4].type, 'Q')
  assert.equal(input[5].type, 'C')
  const changed = moved(input, [3, 0], 3, 5)
  assert.deepEqual(changed[3].coords, [26, 26, 24, 22])
  assert.deepEqual(input[3].coords, [23, 21, 24, 22])
  assert.match(pathData(moved(input, null, 10, 8)), /^M11 13 L31 13/)
})
test('batch ZIP keeps duplicate file names distinct, skips failures and respects hidden layers', () => {
  const result = { ...compose('Lighthouse', 0, '1:1', palettes.Coast, 0), hidden: [0] }
  const file = { name: '../icon.png' }
  const zip = unzipSync(
    zipResults([
      { file, result },
      { file, error: 'failed' },
      { file, result },
    ]),
  )
  assert.deepEqual(Object.keys(zip), ['01-icon.svg', '03-icon.svg'])
  const svg = strFromU8(zip['01-icon.svg'])
  assert.match(svg, /<path/)
  assert.doesNotMatch(svg, /<title>Sky</)
})
test('reference style creation only forwards inline images and reuses the ID for generation', async (t) => {
  const id = '960763c1-d7ec-4b64-b24b-8b2b8eecf622'
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ id, data: [{ b64_json: Buffer.from('<svg/>').toString('base64') }] }),
  )
  const key = 'mock-only'
  const invalid = await createStyle(request({ key, images: ['https://example.org/example.jpg'] }))
  assert.equal(invalid.status, 400)
  assert.equal((await POST(request({ key, ai: true, styleId: 'bad' }))).status, 400)
  assert.equal(mock.mock.callCount(), 0)
  const images = ['data:image/jpeg;base64,/9j/aGVsbG8=']
  assert.deepEqual(await (await createStyle(request({ key, images }))).json(), { id })
  assert.equal(mock.mock.calls[0].arguments[0], 'https://external.api.recraft.ai/v1/styles')
  const body = JSON.parse(mock.mock.calls[0].arguments[1].body)
  assert.deepEqual(body.image_urls, images)
  assert.equal(body.model, 'recraftv3_vector')
  await POST(request({ key, ai: true, styleId: id }))
  const generation = JSON.parse(mock.mock.calls[1].arguments[1].body)
  assert.equal(generation.style_id, id)
  assert.equal(generation.model, body.model)
})

import { briefs, orchid } from '../lib/studio.ts'
import { workflow } from '../lib/comfy.ts'
import { POST as comfy } from '../app/api/comfy/route.ts'
test('coordinated collection contains editable, distinct variations in every style', () => {
  for (const [, prompt] of briefs) {
    for (const style of [0, 1, 2, 3, 4, 5]) {
      const variants = new Set()
      for (let seed = 0; seed < 4; seed++) {
        const result = compose(prompt, style, '16:9', orchid, seed)
        assert.ok(result.layers.length >= 6)
        const svg = wrap(result, [0, 1])
        assert.doesNotMatch(svg, /NaN|undefined|<title>Background/)
        variants.add(svg)
      }
      assert.equal(variants.size, 4)
    }
  }
})
test('ComfyUI accepts custom workflows and keeps number inputs numeric', () => {
  const graph = workflow('modern train', '4:3', 0, orchid, 124, 'test', {
    inputs: ['{{prompt}}', '{{seed}}', '{{width}}', '{{height}}'],
  })
  assert.match(graph.inputs[0], /modern train/)
  assert.deepEqual(graph.inputs.slice(1), [124, 1280, 960])
})
test('ComfyUI rejects anonymous requests and retrieves only the submitted job', async (t) => {
  const env = { ...process.env }
  process.env.COMFY_URL = 'http://localhost:8188'
  process.env.FORMA_ACCESS_TOKEN = 'test'
  delete process.env.COMFY_WORKFLOW
  t.after(() => {
    process.env = env
  })
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url)
    if (url.endsWith('/prompt')) {
      assert.equal(JSON.parse(options.body).prompt[5].inputs.steps, 30)
      return Response.json({ prompt_id: 'job1' })
    }
    if (url.endsWith('/history/job1'))
      return Response.json({
        job1: {
          outputs: { 7: { images: [{ filename: 'a.png', type: 'output', subfolder: '' }] } },
        },
      })
    return new Response('image', { headers: { 'Content-Type': 'image/png' } })
  })
  assert.equal((await comfy(request())).status, 401)
  assert.equal(calls.length, 0)
  const r = request()
  r.headers.set('authorization', 'Bearer test')
  const output = await comfy(r)
  assert.equal(await output.text(), 'image')
  assert.equal(calls.length, 3)
})
