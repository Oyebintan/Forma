import { styles } from './art.ts'
import { closestInk } from './background.ts'

const tones: Record<string, string> = {
  '#141320': 'near black',
  '#595862': 'slate grey',
  '#fdfdfd': 'white',
  '#fff2d4': 'cream',
  '#aa563b': 'terracotta',
  '#804828': 'chestnut brown',
  '#183356': 'navy',
  '#2186ee': 'azure',
  '#94d9f8': 'sky blue',
  '#413999': 'indigo',
  '#00a89b': 'teal',
  '#9adeb5': 'mint',
  '#204c36': 'forest green',
  '#71ad38': 'leaf green',
  '#7045e7': 'violet',
  '#c1aaff': 'lavender',
  '#f56cab': 'pink',
  '#bb113e': 'crimson',
  '#ff3e25': 'red',
  '#ff813b': 'orange',
  '#fdbd40': 'gold',
  '#ffec4d': 'yellow',
}
export function paletteNames(palette: string[]) {
  const colors = Object.keys(tones)
  return palette.map((c) => tones[closestInk(c, colors)])
}
export function cloudBrief(
  prompt: string,
  style: number,
  ratio: string,
  palette: string[],
  seed: number,
  avoid: string,
  variations = 1,
  exact = true,
) {
  return JSON.stringify({
    prompt: prompt.trim(),
    style: styles[style],
    ratio,
    palette,
    seed,
    avoid,
    variations,
    exact,
    tones: paletteNames(palette),
  })
}

type Notebook = { cells: { source: string[] }[] }
export function personalize(book: Notebook, brief: string) {
  // Base64 keeps the prompt as data, independent of Python or notebook syntax.
  const encoded = btoa(
    Array.from(new TextEncoder().encode(brief), (v) => String.fromCharCode(v)).join(''),
  )
  let found = false
  for (const cell of book.cells)
    cell.source = cell.source.map((line) => {
      if (line.trim() !== 'embedded = ""') return line
      found = true
      return 'embedded = "' + encoded + '"\n'
    })
  if (!found) throw Error('Unexpected notebook version. Refresh Forma.')
  return JSON.stringify(book)
}
