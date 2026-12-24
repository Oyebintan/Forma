import { isStyleId } from '../../../lib/reference.ts'

const error = (message: string, status = 400) => Response.json({ message }, { status })
export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return error('Expected JSON.')
  const limit = 12 * 1024 * 1024
  if (Number(request.headers.get('content-length')) > limit)
    return error('Choose fewer references.', 413)
  const body = await request.json().catch(() => null)
  const { key, images } = body ?? {}
  if (typeof key !== 'string' || !key.trim() || key.length > 512)
    return error('Enter your Recraft API key.')
  // Restrict requests to inline, browser-encoded images. Never forward arbitrary URLs.
  if (
    !Array.isArray(images) ||
    images.length < 1 ||
    images.length > 10 ||
    images.some(
      (img) =>
        typeof img !== 'string' || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(img),
    ) ||
    images.join('').length > limit
  )
    return error('Use 1–10 valid image references totaling less than 12 MB.')
  try {
    const result = await fetch('https://external.api.recraft.ai/v1/styles', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'recraftv3_vector', image_urls: images, match: 'regular' }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(110000),
    })
    if (!result.ok)
      return error(
        'Recraft could not create this style. Check your API key, credits and images.',
        502,
      )
    const { id } = await result.json()
    if (!isStyleId(id)) return error('No reusable style ID returned.', 502)
    return Response.json({ id })
  } catch {
    return error('Could not reach Recraft. Try again later.', 502)
  }
}
