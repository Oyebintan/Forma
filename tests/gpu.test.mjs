import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateGPU, gpuInputs } from '../lib/zero.ts'
import { ratios, styles, palettes } from '../lib/art.ts'

const settings = {
  prompt: 'A textile designer in Ìbàdàn weaving an indigo moon 🌙',
  style: 0,
  ratio: '1:1',
  seed: 123,
  palette: palettes.Coast,
}
const host = 'https://tongyi-mai-z-image-turbo.hf.space'
const endpoint = host + '/gradio_api/call/generate'
const png = host + '/gradio_api/file=/tmp/gradio/abc_123/image.png'
const enqueue = () => Response.json({ event_id: 'job-1' })
const complete = (url) =>
  'event: complete\r\ndata: ' + JSON.stringify([[{ image: { url }, caption: '🌙' }]]) + '\r\n\r\n'
const run = (signal = new AbortController().signal, progress = () => {}) =>
  generateGPU(settings, signal, progress)

test('GPU keeps the original brief, colors, style, ratio and seed for every editor preset', () => {
  const descriptions = new Set()
  for (const ratio of Object.keys(ratios))
    for (const [style] of styles.entries()) {
      const { data } = gpuInputs({ ...settings, style, ratio })
      assert.ok(data[0].startsWith(settings.prompt))
      descriptions.add(data[0])
      const [width, height] = data[1].split(' ')[0].split('x').map(Number)
      const [a, b] = ratio.split(':').map(Number)
      assert.equal(width * b, height * a)
      assert.ok(data[1].endsWith('( ' + ratio + ' )'))
      assert.deepEqual(data.slice(2), [123, 8, 3, false, []])
    }
  assert.equal(descriptions.size, styles.length)
  assert.match(gpuInputs(settings).data[0], /navy/)
  for (const change of [{ prompt: ' ' }, { ratio: 'bad' }, { style: 6 }, { seed: -1 }])
    assert.throws(() => gpuInputs({ ...settings, ...change }))
})

test('direct request handles split events and downloads the original without credentials', async (t) => {
  const bytes = new TextEncoder().encode('event: heartbeat\ndata: null\n\n' + complete(png))
  const events = new ReadableStream({
    start(c) {
      for (const b of bytes) c.enqueue(Uint8Array.of(b))
    },
  })
  const replies = [
    enqueue(),
    new Response(events),
    new Response('data', { headers: { 'content-type': 'image/png' } }),
  ]
  const urls = [],
    progress = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.ok(!new Headers(init.headers).has('authorization'))
    if (!urls.length) {
      assert.equal(init.method, 'POST')
      assert.deepEqual(JSON.parse(init.body), gpuInputs(settings))
    }
    urls.push(url)
    return replies.shift()
  })
  const file = await run(undefined, (s) => progress.push(s))
  assert.deepEqual(urls, [endpoint, endpoint + '/job-1', png])
  assert.deepEqual(progress, ['Waiting for GPU', 'Receiving image'])
  assert.equal(file.name, 'Forma-123.png')
  assert.equal(await file.text(), 'data')
})

test('GPU rejects third-party downloads, path traversal, non-images and incomplete events', async (t) => {
  let queue
  t.mock.method(globalThis, 'fetch', async () => queue.shift())
  for (const url of [
    'https://example.org/art.png',
    png.replace('abc_123', '..'),
    png + '?redirect=true',
  ]) {
    queue = [enqueue(), new Response(complete(url))]
    await assert.rejects(run(), /supported illustration/)
  }
  queue = [enqueue(), new Response(complete(png)), new Response('<svg/>')]
  await assert.rejects(run(), /supported image/)
  queue = [enqueue(), new Response('event: heartbeat\ndata: null\n\n')]
  await assert.rejects(run(), /did not finish/)
})

test('quota and cancellation end the request without a fallback provider', async (t) => {
  const replies = [
    new Response('', { status: 429 }),
    enqueue(),
    new Response('event: error\ndata: "GPU quota exceeded"\n\n'),
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  await assert.rejects(run(), /quota/)
  await assert.rejects(run(), /quota/)
  await assert.rejects(run(AbortSignal.abort()), { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 3)
})
