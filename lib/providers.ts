import { CapacityError, generateGPU, gpuInputs, type GPUSettings } from './zero.ts'

type Progress = (label: string) => void
const api = 'https://aihorde.net/api/v2/generate/'
const headers = { 'Client-Agent': 'Forma:1.1:github.com/Oyebintan/Forma', apikey: '0000000000' }
const privacy: RequestInit = {
  credentials: 'omit',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
  cache: 'no-store',
}

function wait(signal: AbortSignal, ms: number) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const stop = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}

async function horde(input: GPUSettings, cancel: AbortSignal, progress: Progress) {
  const signal = AbortSignal.any([cancel, AbortSignal.timeout(3600000)])
  const { data } = gpuInputs({ ...input, high: false })
  // The anonymous queue limits dimensions and sampler work at peak demand.
  const sizes: Record<string, number[]> = {
    '1:1': [1024, 1024],
    '3:4': [768, 1024],
    '4:3': [1024, 768],
    '9:16': [576, 1024],
    '16:9': [1024, 576],
  }
  const [width, height] = sizes[input.ratio]
  let pending = ''
  try {
    progress('Switching to AI Horde')
    const queued = await fetch(api + 'async', {
      ...privacy,
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        prompt: data[0],
        params: {
          width,
          height,
          steps: 8,
          cfg_scale: 1,
          sampler_name: 'k_euler',
          scheduler: 'simple',
          seed: String(input.seed),
        },
        models: ['Z-Image-Turbo'],
        nsfw: false,
        censor_nsfw: true,
        shared: false,
        trusted_workers: true,
        slow_workers: true,
        r2: false,
      }),
    })
    if (queued.status === 403 && (await queued.json().catch(() => null))?.rc === 'KudosUpfront')
      throw Error('Free GPU capacity is full on both services. Please retry later.')
    if (!queued.ok)
      throw Error(
        queued.status === 429
          ? 'AI Horde is also rate limited. Try again later.'
          : 'AI Horde could not accept this request. Try later.',
      )
    const { id } = await queued.json()
    if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id))
      throw Error('Invalid AI Horde ticket.')
    pending = api + 'status/' + id
    while (true) {
      const res = await fetch(api + 'check/' + id, { ...privacy, headers, signal })
      if (!res.ok) throw Error('AI Horde queue unavailable. Try later.')
      const state = await res.json()
      if (state.faulted || state.is_possible === false)
        throw Error('No AI Horde worker could complete the request.')
      if (state.done) break
      const eta = Number(state.wait_time) || 0
      progress(
        'AI Horde · ' +
          (state.processing ? 'Drawing' : eta > 60 ? '~' + Math.ceil(eta / 60) + ' min' : 'Queued'),
      )
      await wait(signal, eta > 120 ? 15000 : 5000)
    }
    const response = await fetch(pending, { ...privacy, headers, signal })
    if (!response.ok) throw Error('Could not retrieve the AI Horde result.')
    pending = ''
    const g = (await response.json()).generations?.[0]
    if (
      !g ||
      g.censored ||
      g.state !== 'ok' ||
      typeof g.img !== 'string' ||
      g.img.length > 23000000
    )
      throw Error('AI Horde did not return an available image.')
    // With r2=false the API embeds WebP bytes. Never fetch a worker-supplied URL.
    const bytes = Uint8Array.from(atob(g.img), (c) => c.charCodeAt(0))
    if (String.fromCharCode(...bytes.slice(8, 12)) !== 'WEBP' || bytes.length > 16777216)
      throw Error('Unexpected AI Horde image.')
    return new File([bytes], 'Forma-' + input.seed + '.webp', { type: 'image/webp' })
  } catch (e) {
    cancel.throwIfAborted()
    if (signal.aborted) throw Error('AI Horde took over an hour. Try again later.')
    if (e instanceof TypeError || e instanceof DOMException)
      throw Error('Could not retrieve an image from AI Horde. Please retry later.')
    throw e
  } finally {
    if (pending)
      void fetch(pending, {
        ...privacy,
        method: 'DELETE',
        headers,
        signal: AbortSignal.timeout(10000),
      }).catch(() => {})
  }
}

export async function generateWithBackup(
  input: GPUSettings,
  signal: AbortSignal,
  progress: Progress,
  allowHorde: boolean,
  cloudToken = '',
) {
  try {
    return { image: await generateGPU(input, signal, progress), model: 'Z-Image Turbo' }
  } catch (error) {
    signal.throwIfAborted()
    if (!(error instanceof CapacityError)) throw error
    if (cloudToken) {
      progress('Switching to Cloudflare')
      const res = await fetch('/api/workers-ai', {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cloudToken },
        body: JSON.stringify(input),
        signal,
      })
      if (res.ok && res.headers.get('content-type') === 'image/jpeg') {
        return {
          image: new File([await res.blob()], 'Forma-' + input.seed + '.jpg', {
            type: 'image/jpeg',
          }),
          model: 'FLUX Schnell · Cloudflare',
        }
      }
      if (!allowHorde || ![429, 503].includes(res.status))
        throw Error('Cloudflare unavailable. Check your free account settings or try later.')
    }
    if (!allowHorde) throw error
    return { image: await horde(input, signal, progress), model: 'Z-Image Turbo · AI Horde' }
  }
}
