// Public Gradio API on the model author's ZeroGPU Space. Requests are made by the
// browser so quota belongs to the caller. Never forward credentials or follow redirects.
import { paletteNames } from './brief.ts'

const host = 'https://tongyi-mai-z-image-turbo.hf.space'
const endpoint = host + '/gradio_api/queue'
const resolutions: Record<string, string> = {
  '1:1': '1024x1024',
  '4:3': '1152x864',
  '3:4': '864x1152',
  '16:9': '1280x720',
  '9:16': '720x1280',
}
const directions = [
  'Flat editorial vector illustration, bold clean silhouettes, solid color blocks, smooth curves and minimal shading.',
  'Precise contour illustration, expressive ink line weights, delicate internal details, open white space, no shading.',
  'Duotone editorial illustration in two contrasting ink colors, simplified shapes, strong value separation.',
  'Modern editorial illustration with soft luminous gradients, layered dimensional forms and crisp boundaries.',
  'Retro screen-printed illustration, warm mid-century poster design, geometric masses and subtle paper texture.',
  'High contrast black and white woodcut illustration, decisive graphic shapes, white negative space, no gray.',
]
export type GPUSettings = {
  prompt: string
  style: number
  ratio: string
  palette: string[]
  high?: boolean
  seed: number
}
export function gpuInputs({ prompt, style, ratio, palette, seed, high }: GPUSettings) {
  if (
    !prompt.trim() ||
    !directions[style] ||
    !Object.hasOwn(resolutions, ratio) ||
    !Number.isSafeInteger(seed) ||
    seed < 0
  )
    throw Error('Check the prompt, seed, style and aspect ratio.')
  const inks = style === 2 ? [palette[0], palette[5]] : palette
  const colors =
    style === 1 || style === 5
      ? ''
      : ' Favor this palette: ' + [...new Set(paletteNames(inks))].join(', ') + '.'
  const description =
    prompt.trim() +
    '\n' +
    directions[style] +
    colors +
    ' Clear focal point and intentional negative space. No watermarks, labels or lettering unless explicitly requested.'
  const sizes: Record<string, string> = high
    ? {
        '1:1': '1536x1536',
        '4:3': '1728x1296',
        '3:4': '1296x1728',
        '16:9': '2048x1152',
        '9:16': '1152x2048',
      }
    : resolutions
  return {
    data: [description, sizes[ratio] + ' ( ' + ratio + ' )', seed, high ? 10 : 8, 3, false, []],
  }
}

export class CapacityError extends Error {}
const quota = 'The free GPU quota is exhausted or rate limited. Try later or select Local.'
const unavailable =
  'The free GPU did not finish. The queue may be full or the prompt may have been declined. Try again later.'
function failure(status: number, detail = '') {
  if (status === 429 || /quota|rate limit|exceeded.*gpu/i.test(detail))
    return new CapacityError(quota)
  if (
    /queue (is )?full|no (available )?gpu|gpu unavailable/i.test(detail) ||
    [502, 503, 504].includes(status)
  )
    return new CapacityError('Free GPU temporarily unavailable.')
  if (status === 401 || status === 403)
    return Error('Hugging Face is limiting anonymous access. Try later or choose another engine.')
  if (status === 400 || status === 422)
    return Error('Hugging Face rejected the request. Try a shorter prompt or another aspect ratio.')
  return Error(unavailable)
}

async function check(res: Response) {
  if (!res.ok) throw failure(res.status, await res.text().catch(() => ''))
  return res
}

// Gradio returns heartbeats followed by a terminal event. Chunks may split a
// UTF-8 character or an event. Stop as soon as the final response arrives.
async function result(res: Response, id: string) {
  const stream = res.body?.getReader()
  if (!stream) throw Error(unavailable)
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await stream.read()
      buffer += decoder.decode(value, { stream: !done })
      if (buffer.length > 1000000) throw Error('Unexpected GPU response size.')
      const frames = buffer.split(/\r?\n\r?\n/)
      buffer = done ? '' : frames.pop()!
      for (const frame of frames) {
        const kind = frame.match(/^event:\s*([\w-]+)/m)?.[1]
        const data = frame
          .split(/\r?\n/)
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trimStart())
          .join('\n')
        if (kind === 'error') throw failure(0, data)
        if (!data) continue
        const event = JSON.parse(data)
        if (event?.event_id !== id) continue
        if (event.msg !== 'process_completed') continue
        if (!event.success) throw failure(0, JSON.stringify([event.title, event.output?.error]))
        const info = event.output?.data
        const url = info?.[0]?.[0]?.image?.url
        if (
          typeof url !== 'string' ||
          !url.startsWith(host + '/gradio_api/file=/tmp/gradio/') ||
          !/^[a-z0-9_-]+\/[a-z0-9_-]+\.(png|webp|jpe?g)$/i.test(
            url.slice((host + '/gradio_api/file=/tmp/gradio/').length),
          )
        )
          throw Error('No supported illustration was returned by the GPU.')
        return url
      }
      if (done) throw Error(unavailable)
    }
  } finally {
    void stream.cancel().catch(() => {})
  }
}
export async function generateGPU(
  input: GPUSettings,
  cancel: AbortSignal,
  progress: (label: string) => void,
) {
  const signal = AbortSignal.any([cancel, AbortSignal.timeout(180000)])
  const options: RequestInit = {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  }
  try {
    signal.throwIfAborted()
    // The simplified call endpoint strips ZeroGPU quota details. Use the
    // Space's generate queue (Gradio function 2) to distinguish rejections.
    const session_hash = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
      v.toString(16).padStart(2, '0'),
    ).join('')
    const queued = await check(
      await fetch(endpoint + '/join', {
        ...options,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...gpuInputs(input), session_hash, fn_index: 2 }),
      }),
    )
    const { event_id: id } = await queued.json()
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(id)) throw Error(unavailable)
    progress('Waiting for GPU')
    const url = await result(
      await check(await fetch(endpoint + '/data?session_hash=' + session_hash, options)),
      id,
    )
    progress('Receiving image')
    const res = await check(await fetch(url, options))
    const type = res.headers.get('content-type')?.split(';')[0]
    if (!type || !['image/png', 'image/webp', 'image/jpeg'].includes(type))
      throw Error('The GPU did not return a supported image.')
    const max = 16 * 1024 * 1024
    if (Number(res.headers.get('content-length')) > max) throw Error('GPU image exceeds 16 MB.')
    const blob = await res.blob()
    signal.throwIfAborted()
    if (!blob.size || blob.size > max) throw Error('The GPU returned an empty or oversized image.')
    return new File([blob], 'Forma-' + input.seed + '.' + type.split('/')[1], { type })
  } catch (error) {
    cancel.throwIfAborted()
    if (signal.aborted) throw Error('The GPU took more than 3 minutes. Please try later.')
    if (error instanceof TypeError)
      throw Error('Could not reach Hugging Face. Check your network or try again later.')
    if (error instanceof SyntaxError) throw Error(unavailable)
    throw error
  }
}
