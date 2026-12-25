// Enforce a byte limit even when the transport does not send Content-Length.
export async function jsonBody(request: Request, limit = 16384) {
  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    return Response.json({ message: 'Expected a JSON request.' }, { status: 415 })
  const tooLarge = () =>
    Response.json(
      { message: 'Request too large. Reduce the prompt or references.' },
      { status: 413 },
    )
  if (Number(request.headers.get('content-length')) > limit) return tooLarge()
  const reader = request.body?.getReader()
  try {
    const chunks: Uint8Array[] = []
    let size = 0
    while (reader) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        void reader.cancel().catch(() => {})
        return tooLarge()
      }
      chunks.push(value)
    }
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch {
    /* malformed requests share one response */
  } finally {
    reader?.releaseLock()
  }
  return Response.json({ message: 'Expected a JSON object.' }, { status: 400 })
}
