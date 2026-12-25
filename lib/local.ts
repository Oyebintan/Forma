import { cityArt, cityIndex } from './city.ts'
import { briefFor, studio } from './studio.ts'
import { match } from './match.ts'
import { icons } from '@iconify-json/fluent-emoji-flat'
import { draw } from './scenes.ts'
import { palettes, mix } from './art.ts'

import { license } from './credit.ts'
export const subjects = Object.keys(icons.icons)
const available = new Set(subjects)
export function identify(prompt: string) {
  const { scene, names } = match(prompt, available)
  return { scene, names }
}

// Preserve shading on imported subjects while harmonizing their fills with a custom palette.
function tint(body: string, palette: string[]) {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    return (0.24 * r + 0.63 * g + 0.13 * b) / 255
  }
  const ramp = palette.slice().sort((a, b) => luminance(a) - luminance(b))
  return body.replace(/(fill|stroke|stop-color)="(#[a-f0-9]{6})"/gi, (_, attr, c) => {
    const position = luminance(c) * 5
    const i = Math.min(4, Math.floor(position))
    const color = mix(ramp[i], ramp[i + 1], position - i)
    return attr + '="' + color + '"'
  })
}
export function compose(
  prompt: string,
  style: number,
  ratio: string,
  palette: string[],
  seed: number,
) {
  if (cityIndex(prompt) >= 0) return { ...cityArt(prompt, style, ratio, palette, seed), palette }
  if (briefFor(prompt) >= 0) return { ...studio(prompt, style, ratio, palette, seed), palette }
  const { scene, names } = identify(prompt)
  if (!scene && !names.length && !/\b(space|stars|night|galaxy)\b/i.test(prompt)) return null
  const subjects = names.map((key, index) => {
    const body = icons.icons[key].body
      .replace(/id="([^"]+)"/g, 'id="obj' + index + '-$1"')
      .replace(/url\(#/g, 'url(#obj' + index + '-')
      .replace(/href="#/g, 'href="#obj' + index + '-')
      .replace(
        /#([\da-f]{3})\b/gi,
        (_, r) =>
          '#' +
          r
            .split('')
            .map((c: string) => c + c)
            .join(''),
      )
    const usePalette = palette.join() !== palettes.Coast.join() && [0, 3].includes(style)
    return { name: key.replaceAll('-', ' '), body: usePalette ? tint(body, palette) : body }
  })
  if (/\b(night|moon|midnight|galaxy)\b/i.test(prompt) && palette.join() === palettes.Coast.join())
    palette = palettes.Midnight
  return {
    ...draw(prompt, style, ratio, palette, seed, subjects, names.length ? license : ''),
    palette,
  }
}
