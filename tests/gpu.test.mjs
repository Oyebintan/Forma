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
const endpoint = host + '/gradio_api/queue'
const png = host + '/gradio_api/file=/tmp/gradio/abc_123/image.png'
const enqueue = () => Response.json({ event_id: 'job-1' })
const complete = (url) =>
  'data: ' +
  JSON.stringify({
    event_id: 'job-1',
    msg: 'process_completed',
    success: true,
    output: { data: [[{ image: { url }, caption: '🌙' }]] },
  }) +
  '\r\n\r\n'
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
  let session
  const urls = [],
    progress = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.ok(!new Headers(init.headers).has('authorization'))
    if (!urls.length) {
      assert.equal(init.method, 'POST')
      const body = JSON.parse(init.body)
      assert.deepEqual(body.data, gpuInputs(settings).data)
      session = body.session_hash
      assert.match(session, /^[0-9a-f]{32}$/)
    }
    urls.push(url)
    return replies.shift()
  })
  const file = await run(undefined, (s) => progress.push(s))
  assert.deepEqual(urls, [endpoint + '/join', endpoint + '/data?session_hash=' + session, png])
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

import { generateWithBackup } from '../lib/providers.ts'

test('high detail uses supported larger sizes and increased steps', () => {
  for (const [ratio, size] of Object.entries({
    '1:1': '1536x1536',
    '4:3': '1728x1296',
    '3:4': '1296x1728',
    '16:9': '2048x1152',
    '9:16': '1152x2048',
  })) {
    const { data } = gpuInputs({ ...settings, ratio, high: true })
    assert.equal(data[1], size + ' ( ' + ratio + ' )')
    assert.equal(data[3], 10)
  }
})

test('quota switches automatically to an anonymous Horde worker and preserves prompt and seed', async (t) => {
  const steps = [
    new Response('', { status: 429 }),
    Response.json({ id: '12345678-0000-0000-0000-000000000000' }),
    Response.json({ done: true }),
    Response.json({ generations: [{ state: 'ok', img: btoa('RIFF0000WEBP') }] }),
  ]
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push([url, options])
    return steps.shift()
  })
  const { image, model } = await generateWithBackup(
    settings,
    new AbortController().signal,
    () => {},
    true,
  )
  assert.equal(model, 'Z-Image Turbo · AI Horde')
  assert.equal(image.type, 'image/webp')
  assert.equal(requests[1][0], 'https://aihorde.net/api/v2/generate/async')
  const body = JSON.parse(requests[1][1].body)
  assert.ok(body.prompt.includes(settings.prompt))
  assert.equal(body.params.seed, '123')
  assert.equal(body.params.steps, 8)
  assert.equal(body.r2, false)
  assert.equal(body.censor_nsfw, true)
  assert.equal(requests.length, 4)
})

test('no community fallback when disabled, refused, or cancelled', async (t) => {
  const replies = [
    new Response('', { status: 429 }),
    new Response('', { status: 400 }),
    enqueue(),
    new Response('event: error\ndata: "declined"\n\n'),
  ]
  const mock = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  for (const allow of [false, true, true])
    await assert.rejects(
      generateWithBackup(settings, new AbortController().signal, () => {}, allow),
    )
  await assert.rejects(generateWithBackup(settings, AbortSignal.abort(), () => {}, true))
  assert.equal(mock.mock.callCount(), 4)
})

test('configured Workers Free gets the access token only on same origin', async (t) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push([url, init])
    if (requests.length === 1) return new Response('', { status: 503 })
    return new Response('image', { headers: { 'content-type': 'image/jpeg' } })
  })
  const output = await generateWithBackup(
    settings,
    new AbortController().signal,
    () => {},
    true,
    'private',
  )
  assert.equal(requests.length, 2)
  assert.equal(requests[0][1].headers.Authorization, undefined)
  assert.equal(requests[1][0], '/api/workers-ai')
  assert.equal(requests[1][1].headers.Authorization, 'Bearer private')
  assert.equal(output.image.type, 'image/jpeg')
})
