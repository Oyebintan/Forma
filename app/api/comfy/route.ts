import { jsonBody } from '../../../lib/request.ts'
import { readFile } from 'node:fs/promises'
import { timingSafeEqual } from 'node:crypto'
import { workflow } from '../../../lib/comfy.ts'
import { ratios, styles } from '../../../lib/art.ts'
const failure = (message: string, status = 400) => Response.json({ message }, { status })
export async function POST(req: Request) {
  const {
    COMFY_URL: url,
    FORMA_ACCESS_TOKEN: secret,
    COMFY_TOKEN,
    COMFY_CHECKPOINT,
    COMFY_WORKFLOW,
  } = process.env
  if (!url || !secret)
    return failure('Configure COMFY_URL and FORMA_ACCESS_TOKEN on your Forma server first.', 503)
  const auth = Buffer.from(req.headers.get('authorization') || '')
  const compare = Buffer.from('Bearer ' + secret)
  if (auth.length !== compare.length || !timingSafeEqual(auth, compare))
    return failure('Check your Forma access token.', 401)
  const body = await jsonBody(req)
  if (body instanceof Response) return body
  const { prompt, ratio, seed, palette, style } = body
  if (
    typeof prompt !== 'string' ||
    !prompt.trim() ||
    prompt.length > 500 ||
    typeof ratio !== 'string' ||
    !Object.hasOwn(ratios, ratio) ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    !Number.isInteger(style) ||
    !styles[style] ||
    !Array.isArray(palette) ||
    palette.length !== 6 ||
    !palette.every((v) => typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v))
  )
    return failure('Invalid artwork settings.')
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(900000)])
  async function call(path: string, body?: unknown) {
    const r = await fetch(url!.replace(/\/$/, '') + '/' + path, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      redirect: 'error',
      signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(COMFY_TOKEN ? { Authorization: 'Bearer ' + COMFY_TOKEN } : {}),
      },
    })
    if (!r.ok) throw Error()
    return r
  }
  try {
    const custom = COMFY_WORKFLOW ? JSON.parse(await readFile(COMFY_WORKFLOW, 'utf8')) : undefined
    const graph = workflow(
      prompt,
      ratio,
      style,
      palette,
      seed,
      COMFY_CHECKPOINT || 'sd_xl_base_1.0.safetensors',
      custom,
    )
    const { prompt_id: id } = await (await call('prompt', { prompt: graph })).json()
    if (typeof id !== 'string' || !/^[\w-]+$/.test(id)) throw Error()
    while (!signal.aborted) {
      const job = (await (await call('history/' + id)).json())[id]
      if (job) {
        if (job.status?.status_str === 'error')
          return failure('Generation failed. Check ComfyUI logs and available GPU memory.', 502)
        const image = Object.values(job.outputs || {})
          .flatMap(
            (out) =>
              (out as { images?: { type: string; filename: string; subfolder: string }[] })
                .images || [],
          )
          .find((i) => i.type === 'output')
        if (!image) return failure('Your workflow must include a Save Image node.', 502)
        const res = await call('view?' + new URLSearchParams({ ...image }))
        const type = res.headers.get('content-type')?.split(';')[0]
        if (!type || !['image/png', 'image/webp', 'image/jpeg'].includes(type)) throw Error()
        return new Response(res.body, {
          headers: { 'Content-Type': type, 'Cache-Control': 'no-store' },
        })
      }
      await new Promise((resolve) => setTimeout(resolve, 1500))
    }
  } catch {
    if (!signal.aborted)
      return failure(
        'Could not run ComfyUI. Check the configured URL, workflow and checkpoint.',
        502,
      )
  }
  return failure('Request stopped. Check ComfyUI for remaining jobs.', 504)
}
