import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
import { wrap, styles } from '../lib/art.ts'
import { compose, identify } from '../lib/local.ts'
import { cityBriefs, citrus } from '../lib/city.ts'
import { cloudBrief, personalize } from '../lib/brief.ts'
import { cloudResults } from '../lib/cloud-result.ts'
import { closestInk, cutout } from '../lib/background.ts'
import { duplicate, removeLayer, applyInks, element, shapes } from '../lib/elements.ts'
import { optimizeSVG } from '../lib/optimize.ts'
import { jsonBody } from '../lib/request.ts'
import { POST } from '../app/api/generate/route.ts'

test('City stories produces layered, repeatable compositions across styles and seeds', () => {
  for (const [, prompt] of cityBriefs)
    for (let style = 0; style < styles.length; style++) {
      const render = (n) => compose(prompt, style, '1:1', citrus, n)
      const variants = new Set()
      for (let seed = 0; seed < 4; seed++) {
        const art = render(seed)
        assert.ok(art.layers.length >= 6)
        const svg = wrap(art)
        assert.doesNotMatch(svg, /NaN|undefined|Infinity|<image/)
        assert.equal(wrap(render(seed)), svg)
        variants.add(svg)
      }
      assert.equal(variants.size, 4)
    }
})
test('local prompts accept three subjects, honor simple exclusions and preserve vertical order', () => {
  assert.deepEqual(identify('cat, robot, fox').names, ['cat', 'robot', 'fox'])
  assert.deepEqual(identify('robot without a cat').names, ['robot'])
  const layers = (prompt) => compose(prompt, 0, '1:1', citrus, 9).layers.map((l) => l.body)
  assert.notDeepEqual(layers('cat above a dog'), layers('cat below a dog'))
  assert.equal(identify('a snowflake').scene, false)
})
test('edge-connected background removal preserves enclosed details and alpha', () => {
  const pixels = new Uint8ClampedArray(5 * 5 * 4).fill(255)
  for (const i of [6, 7, 8, 11, 13, 16, 17, 18]) pixels.fill(0, i * 4, i * 4 + 3)
  cutout(pixels, 5, 5, 35)
  assert.equal(pixels[3], 0)
  assert.equal(pixels[12 * 4 + 3], 255)
  assert.equal(pixels[23 * 4 + 3], 0)
  assert.equal(pixels[6 * 4 + 3], 255)
  const transparent = new Uint8ClampedArray(16)
  cutout(transparent, 2, 2, 100)
  assert.equal(transparent[3], 0)
})
test('palette mapping changes paint without rewriting IDs, references or geometry', () => {
  const art = {
    layers: [{ name: '#ffffff', body: '<rect id="ffffff" fill="#ffffff" stroke="url(#ffffff)"/>' }],
    defs: '<stop stop-color="#000000"/>',
  }
  const next = applyInks(art, citrus)
  assert.equal(closestInk('#ffffff', citrus), citrus[5])
  assert.equal(next.layers[0].name, citrus[5])
  assert.ok(next.layers[0].body.includes('url(#ffffff)'))
  assert.match(next.defs, /#162e37/)
  assert.match(art.defs, /#000000/)
})
test('element controls preserve hidden indices, unique references and minimum visible layers', () => {
  const art = {
    viewBox: '0 0 100 100',
    hidden: [1],
    layers: [
      { name: 'Main', body: '<g id="hero"><circle fill="url(#hero)"/></g>' },
      { name: 'Shadow', body: '' },
    ],
  }
  const copied = duplicate(art, 0)
  assert.deepEqual(copied.hidden, [2])
  assert.doesNotMatch(copied.layers[1].body, /id="hero"|url\(#hero\)/)
  assert.deepEqual(removeLayer(copied, 1).layers, art.layers)
  assert.equal(removeLayer(art, 0), art)
  for (const shape of shapes) assert.match(element(shape, '#ff0000'), /#ff0000/)
})
test('optimized SVG compacts paths, preserves credits and escapes layer titles', () => {
  const svg = wrap({
    width: 100,
    height: 100,
    viewBox: '0 0 100 100',
    credit: '<!-- credit -->',
    layers: [{ name: 'Rock & <Roll>', body: '<path fill="#ffffff" d="M 0 0 L 1 2 L 1 5 Z"/>' }],
  })
  const optimized = optimizeSVG(svg)
  assert.ok(optimized.length < svg.length)
  assert.match(optimized, /Rock &amp; &lt;Roll&gt;/)
  assert.match(optimized, /<!-- credit -->/)
  assert.match(optimized, /fill="#fff"/)
})
test('personalized notebook round trips arbitrary prompt data without executing it', () => {
  const prompt = 'A portrait of Òṣun 🌻\n"\' # sample'
  const brief = cloudBrief(prompt, 3, '9:16', citrus, 120, 'blur', 3)
  const template = JSON.parse(readFileSync('public/Forma-Cloud.ipynb', 'utf8'))
  const preset = JSON.parse(personalize(template, brief))
  const code = preset.cells.map((c) => c.source.join('')).join('\n')
  assert.ok(!code.includes(prompt))
  const encoded = code.match(/^embedded = "([\w+/=]+)"/m)[1]
  assert.equal(Buffer.from(encoded, 'base64').toString(), brief)
  const zip = zipSync({
    'brief.json': strToU8(brief),
    'Forma-120.svg': strToU8('<svg/>'),
    other: strToU8('skip'),
  })
  const [result] = cloudResults(zip)
  assert.equal(result.brief.prompt, prompt)
  assert.equal(result.seed, 120)
  assert.equal(result.brief.style, 3)
  assert.equal(result.brief.ratio, '9:16')
  assert.deepEqual(result.brief.palette, citrus)
})
test('cloud ZIP ignores arbitrary file names and limits the number of artworks', () => {
  assert.throws(() => cloudResults(zipSync({ 'file.svg': strToU8('wrong') })))
  const tooMany = Object.fromEntries(
    Array.from({ length: 5 }, (_, i) => ['Forma-' + i + '.svg', strToU8('<svg/>')]),
  )
  assert.throws(() => cloudResults(zipSync(tooMany)))
})
test('server enforces actual bytes, content type and malformed input', async () => {
  const request = (str) =>
    new Request('http://localhost/api/generate', {
      method: 'POST',
      body: str,
      headers: { 'content-type': 'application/json' },
    })
  assert.equal((await jsonBody(request('{"large":"🌻"}'), 13)).status, 413)
  assert.equal((await POST(request('{'))).status, 400)
  assert.equal((await POST(request('{"prompt":"' + 'a'.repeat(17000) + '"}'))).status, 413)
  assert.equal(
    (await POST(new Request('http://localhost', { method: 'POST', body: '{}' }))).status,
    415,
  )
})
