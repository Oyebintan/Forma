// Flood from the border, never through the subject to similarly colored enclosed details.
export function cutout(data: Uint8ClampedArray, width: number, height: number, tolerance: number) {
  const end = width * height
  const corners = [0, width - 1, end - width, end - 1].map((i) => data.slice(i * 4, i * 4 + 4))
  const score = (c: Uint8ClampedArray) =>
    corners.filter((d) => c.every((v, i) => Math.abs(v - d[i]) <= tolerance)).length
  const bg = corners.reduce((a, b) => (score(a) >= score(b) ? a : b))
  if (bg[3] < 160) return
  const pixels = new Uint32Array(end)
  let length = 0
  function check(p: number) {
    const i = p * 4
    if (
      data[i + 3] < 96 ||
      Math.abs(data[i] - bg[0]) > tolerance ||
      Math.abs(data[i + 1] - bg[1]) > tolerance ||
      Math.abs(data[i + 2] - bg[2]) > tolerance
    )
      return
    data[i + 3] = 0
    pixels[length++] = p
  }
  for (let i = 0; i < width; i++) {
    check(i)
    check(end - width + i)
  }
  for (let i = 0; i < end; i += width) {
    check(i)
    check(i + width - 1)
  }
  for (let i = 0; i < length; i++) {
    const pos = pixels[i]
    if (pos >= width) check(pos - width)
    if (pos < end - width) check(pos + width)
    if (pos % width) check(pos - 1)
    if ((pos + 1) % width) check(pos + 1)
  }
}
export function closestInk(hex: string, colors: string[]) {
  const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
  const source = rgb(hex)
  let best = Infinity,
    ink = hex
  for (const color of colors) {
    const distance = rgb(color).reduce(
      (d, v, i) => d + [0.3, 0.59, 0.11][i] * (v - source[i]) ** 2,
      0,
    )
    if (distance < best) {
      best = distance
      ink = color
    }
  }
  return ink
}
