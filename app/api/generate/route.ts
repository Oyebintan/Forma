import { jsonBody } from '../../../lib/request.ts'
import { isStyleId } from '../../../lib/reference.ts'
import { ratios, styles } from '../../../lib/art.ts'
import { compose, subjects } from '../../../lib/local.ts'

const error = (message: string, status = 400) => Response.json({ message }, { status })
const sizes: Record<string, string> = {
  '1:1': '1024x1024',
  '4:3': '1365x1024',
  '3:4': '1024x1365',
  '16:9': '1820x1024',
  '9:16': '1024x1820',
}
export async function POST(request: Request) {
  const data = await jsonBody(request)
  if (data instanceof Response) return data
  const { prompt, style, palette, ratio, seed, ai, key, styleId } = data
  if (
    (styleId !== undefined && (!ai || !isStyleId(styleId))) ||
    typeof prompt !== 'string' ||
    !prompt.trim() ||
    prompt.length > 500 ||
    !Number.isInteger(style) ||
    !styles[style] ||
    typeof ratio !== 'string' ||
    !Object.hasOwn(ratios, ratio) ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    (ai !== undefined && typeof ai !== 'boolean') ||
    !Array.isArray(palette) ||
    palette.length !== 6 ||
    !palette.every((c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
  )
    return error('Check the prompt, style, colors and aspect ratio.')
  if (!ai) {
    const result = compose(prompt, style, ratio, palette, seed)
    if (!result)
      return error(
        'No local match. Try a cabin, fox, sailboat or camera, or select Free GPU for custom subjects.',
        422,
      )
    return Response.json(result)
  }
  // The user's key is supplied per request, never placed in a URL, logged or persisted.
  if (typeof key !== 'string' || !key.trim() || key.length > 512)
    return error('Enter your Recraft API key.')
  try {
    const res = await fetch('https://external.api.recraft.ai/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'recraftv3_vector',
        prompt: styleId ? prompt : styles[style] + ' illustration. ' + prompt,
        style_id: styleId,
        size: sizes[ratio],
        response_format: 'b64_json',
        controls: {
          colors: palette.map((c) => ({
            rgb: [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)),
          })),
        },
      }),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(110000)]),
      redirect: 'error',
      cache: 'no-store',
    })
    if (!res.ok)
      return error(
        (
          {
            401: 'Check your Recraft API key.',
            403: 'Recraft denied access. Check your key and API credits.',
            402: 'Insufficient Recraft API credits.',
            429: 'Recraft rate limit reached. Try again later.',
            400: 'Recraft rejected the request. Try a different prompt or square canvas.',
          } as Record<number, string>
        )[res.status] || 'Recraft could not generate this image. Try again later.',
        502,
      )
    const content = (await res.json())?.data?.[0]?.b64_json
    if (typeof content !== 'string' || content.length > 24000000)
      return error('Recraft did not return a usable vector.', 502)
    return Response.json({ svg: Buffer.from(content, 'base64').toString('utf8') })
  } catch {
    return error('Could not reach Recraft. Check the connection or try again later.', 502)
  }
}

export function GET() {
  return Response.json(subjects, { headers: { 'Cache-Control': 'public, max-age=86400' } })
}
