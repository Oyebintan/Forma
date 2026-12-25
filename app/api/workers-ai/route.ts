import { timingSafeEqual } from 'node:crypto'
import { jsonBody } from '../../../lib/request.ts'
import { gpuInputs } from '../../../lib/zero.ts'

// Only enable on an explicitly configured Workers Free account.
export async function POST(req: Request) {
  const { CF_FREE_ACCOUNT_ID: id, CF_AI_TOKEN: key, FORMA_ACCESS_TOKEN: secret } = process.env
  if (!id || !/^[a-f0-9]{32}$/i.test(id) || !key || !secret)
    return new Response(null, { status: 503 })
  const auth = Buffer.from(req.headers.get('authorization') || '')
  const expected = Buffer.from('Bearer ' + secret)
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected))
    return new Response(null, { status: 401 })
  const body = await jsonBody(req)
  if (body instanceof Response) return body
  if (
    typeof body.prompt !== 'string' ||
    body.prompt.length > 500 ||
    !Array.isArray(body.palette) ||
    body.palette.length !== 6 ||
    !body.palette.every((c: unknown) => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c))
  )
    return new Response(null, { status: 400 })
  let data
  try {
    data = gpuInputs({ ...body, high: false }).data
  } catch {
    return new Response(null, { status: 400 })
  }
  const [width, height] = String(data[1]).split(' ')[0].split('x').map(Number)
  const upstream = await fetch(
    'https://api.cloudflare.com/client/v4/accounts/' +
      id +
      '/ai/run/@cf/black-forest-labs/flux-1-schnell',
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: data[0], steps: 4, width, height, seed: body.seed }),
      redirect: 'error',
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(90000)]),
    },
  )
  if (!upstream.ok) return new Response(null, { status: upstream.status })
  const image = (await upstream.json()).result?.image
  if (typeof image !== 'string' || !image.startsWith('/9j/') || image.length > 23000000)
    return new Response(null, { status: 502 })
  return new Response(Buffer.from(image, 'base64'), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' },
  })
}
