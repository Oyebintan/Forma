import { g, dot, opacity, repeat, p, line, rect, gradient, mix, seeded, ratios } from './art.ts'
import type { Layer, Drawing } from './art.ts'
import { headland, house, lighthouse, ocean, sail } from './coast.ts'

function flowers([ink, blue, aqua, red, gold, light]: string[], rnd: () => number) {
  const stem = (x: number, y: number, size: number, angle: number, color: string) =>
    g(
      line(ink, 4, 'M0 10Q-11-48 3-85') +
        p(ink, 'M-2-30Q-26-33-35-68Q-10-58-2-30M-4-15Q9-47 27-48Q25-29-4-15') +
        g(
          repeat(6, (i) => g(p(color, 'M0 4Q-24-21-10-25Q0-22 5-27Q18-19 0 4'), 0, 0, 1, i * 60)) +
            dot(ink, 0, 0, 7) +
            dot(gold, 2, -3, 2),
          3,
          -83,
          1,
          angle,
        ),
      x,
      y,
      size,
      angle,
    )
  const grass = (x: number, y: number, s: number) =>
    g(
      repeat(7, () =>
        g(
          p(ink, 'M-4 20Q-10-59 15-110Q3-60 5 15Z'),
          0,
          0,
          0.5 + rnd(),
          Math.floor(rnd() * 136) - 68,
        ),
      ),
      x,
      y,
      s,
    )
  return (
    p(
      ink,
      'M-400 607Q-118 584 55 723L92 720L225 823L257 820L370 897L455 1000L587 1028L858 987L931 947L1106 928L1550 670V1288H-400Z',
    ) +
    repeat(21, (i) => grass(i * 23, 684 + i * 16, 1.15 - rnd() * 0.64)) +
    repeat(8, (i) => grass(864 + i * 23, 1007 - i * 9, 0.6)) +
    repeat(21, (i) =>
      stem(
        i * 20,
        702 + i * 14 + rnd() * 56,
        0.56 + rnd() * 0.76,
        Math.round(rnd() * 86 - 30),
        i % 4 === 0 ? gold : red,
      ),
    ) +
    repeat(11, (i) =>
      stem(
        855 + i * 17,
        1030 - i * 7,
        0.34 + rnd() * 0.59,
        Math.round(rnd() * 69 - 36),
        i % 3 ? gold : red,
      ),
    ) +
    repeat(38, (i) =>
      g(
        p(i % 3 ? blue : aqua, 'M0 0Q-10-33 5-63Q20-26 0 0'),
        i * 12,
        Math.round(752 + i * 8 + rnd() * 146),
        0.3 + rnd(),
        Math.round(rnd() * 140 - 70),
      ),
    )
  )
}

function sky(
  colors: string[],
  rnd: () => number,
  night: boolean,
  location: number,
  large: boolean,
  clouds: boolean,
) {
  const [ink, blue, aqua, red, gold, light] = colors
  const y = large ? 316 : 354
  const sun = night
    ? dot(light, location, y - 80, 102) + dot(gold, location + 39, y - 112, 98)
    : dot(light, location, y, large ? 151 : 119)
  const cloud = p(
    light,
    'M-42 0Q-9-5 35-6Q53-25 89-21Q105-42 132-40Q171-107 236-74Q265-62 277-38Q318-45 342-22Q379-31 404-8L502 0Z M70 11L283 6L228 14Z',
  )
  return (
    rect('url(#sky)', -500, -420, 2050, 1730) +
    sun +
    (night
      ? repeat(110, () =>
          dot(
            light,
            Math.round(rnd() * 1840 - 420),
            Math.round(rnd() * 810 - 280),
            1 + Math.round(rnd() * 2),
          ),
        )
      : clouds
        ? opacity(
            g(cloud, -282, 211, 1.06) +
              g(cloud, 824, 164, 0.81) +
              g(cloud, 565, 425, 1.26) +
              g(cloud, -32, 396, 0.64) +
              p(
                light,
                'M-340 248L130 241L49 249L175 252L-167 257Z M817 189L1054 184L1224 192L856 197Z M695 352L932 344L870 355Z M20 292L212 286L195 293L61 295Z M-355 433L273 416L144 431L181 433L-187 446Z M441 381L689 376L620 381Z',
              ),
            0.77,
          )
        : '')
  )
}
function birds(ink: string, rnd: () => number) {
  const gull = p(ink, 'M-57-9Q-22-14 0 4Q13-23 56-26Q20-16 4 13Q1 18-4 12Q-21-5-57-9')
  return [
    [490, 220, 0.82, -10],
    [550, 154, 0.47, -16],
    [599, 263, 0.55, 12],
    [147, 324, 0.59, 16],
    [203, 268, 0.35, -8],
    [882, 300, 0.38, 18],
    [923, 268, 0.22, 21],
  ]
    .map(([x, y, s, a]) =>
      g(gull, x + Math.round(30 * rnd()), y + Math.round(50 * rnd() - 25), s, a),
    )
    .join('')
}
function distant([ink, blue, aqua, red, gold, light]: string[]) {
  return (
    p(
      mix(blue, light, 0.5),
      'M-500 432L-37 459L114 492L168 476L382 523L542 516L615 533L654 526L709 539L834 484L857 486L882 474L911 476L1192 375L1500 456V575H-500Z',
    ) +
    p(
      mix(blue, light, 0.25),
      'M-400 468L210 542L583 533L731 558L805 537L849 535L976 495L1175 436L1507 434V565H-400Z',
    ) +
    p(
      blue,
      'M-500 493L-25 506L491 562H741L827 549L835 545L903 543L972 517L1014 514L1050 477L1254 434L1552 434V565H-500Z',
    )
  )
}
function mountain(colors: string[], rnd: () => number, cabin: boolean) {
  const [ink, blue, aqua, red, gold, light] = colors
  const peak = (x: number, y: number, s: number) =>
    g(
      p(blue, 'M-540 400L-241 174L-218 180L-66 64L-55 68L0 0L26 31L45 39L103 99L121 97L458 389Z') +
        p(aqua, 'M0 0L26 31L45 39L103 99L121 97L458 389L99 338L11 167L35 173L-10 84Z') +
        p(
          light,
          'M-141 119L-66 64L-55 68L0 0L26 31L45 39L103 99L121 97L231 191L119 121L130 151L61 102L83 157L17 81L0 30L-31 114L-43 84Z',
        ),
      x,
      y,
      s,
    )
  const pine = (x: number, y: number, s: number, c: string) =>
    g(
      p(
        c,
        'M-5 6V-23L-51-17L-22-63L-38-60L-14-106L-28-100L0-177L27-101L13-106L39-60L24-65L49-21L5-27V7Z',
      ),
      x,
      y,
      s,
    )
  return (
    peak(155, 312, 1.25) +
    peak(865, 386, 1.12) +
    peak(477, 236, 1.24) +
    p(ink, 'M-550 510Q221 756 824 529L1502 403V680H-550Z') +
    repeat(100, (i) =>
      pine(i * 19 - 430, Math.round(642 - Math.abs(i * 19 - 850) * 0.19), 0.21 + rnd() * 0.54, ink),
    ) +
    rect(aqua, -500, 644, 2100, 720) +
    repeat(70, (i) =>
      rect(
        i % 2 ? blue : light,
        Math.ceil(1770 * rnd() - 360),
        Math.ceil(rnd() * 432 + 645),
        Math.ceil(rnd() * 225 + 4),
        Math.ceil(rnd() * 5),
      ),
    ) +
    p(ink, 'M-500 561L-174 672L224 683Q402 709 849 943L1034 940L1584 629V1334H-500Z') +
    p(gold, 'M-500 688L264 682L412 662L586 690L696 736L418 735L178 853L-500 883Z') +
    (cabin ? house(colors, 428, 696, 1.53) : '') +
    repeat(16, (i) => pine(i * 24 - 131, Math.ceil(743 + rnd() * 155), 0.65 + rnd() * 2, ink)) +
    repeat(15, (i) => pine(i * 30 + 804, Math.ceil(970 + rnd() * 75), 0.55 + rnd() * 1.92, ink))
  )
}

function skyline([ink, blue, aqua, red, gold, light]: string[], rnd: () => number) {
  return [aqua, blue, ink]
    .map((color, j) =>
      repeat(19, (i) => {
        const h = Math.round(360 + rnd() * 419 - j * 127)
        return g(
          rect(color, 0, 0, 110, h + 400) +
            rect(color, 12, -19, 80, 35) +
            line(color, 4, 'M27 0v-61') +
            repeat(48, (k) =>
              rnd() > 0.45
                ? rect(
                    j === 0 ? light : gold,
                    (k % 4) * 24 + 10,
                    Math.floor(k / 4) * 39 + 22,
                    12,
                    23,
                  )
                : '',
            ),
          i * 108 - 427 - j * 27,
          1000 - h,
        )
      }),
    )
    .join('')
}
function ornaments(colors: string[], rnd: () => number) {
  const [ink, blue, aqua, red, gold, light] = colors
  return (
    p(light, 'M-500-400H1510V1400H-500Z') +
    g(
      p(
        gold,
        'M-363-58C-304-289-82-403 147-350C293-316 420-108 349 111C278 330 18 421-209 333C-369 271-414 114-363-58',
      ),
      500,
      500,
      1,
      rnd() * 360,
    ) +
    repeat(18, (i) => {
      const a = i * 0.349
      return g(
        p(
          [blue, aqua, red, ink][i % 4],
          i % 2
            ? 'M0-44Q4-5 34 0Q4 4 0 44Q-4 4-34 0Q-4-5 0-44'
            : 'M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
        ),
        Math.round(500 + 421 * Math.cos(a)),
        Math.round(500 + 416 * Math.sin(a)),
        0.45 + rnd(),
      )
    })
  )
}
export type Subject = { body: string; name: string }
export function styleArt(art: Drawing, style: number, colors: string[]) {
  // Remap fills, keeping the vector shape boundaries intact.
  const [ink, , , , , light] = colors
  const lookup = new Map<string, string>()
  function paint(hex: string) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const value = (0.26 * c[0] + 0.6 * c[1] + 0.14 * c[2]) / 255
    if (style === 1) return value > 0.21 ? '#fffdf8' : '#1b232b'
    if (style === 2)
      return mix(
        ink === '#102942' ? '#27125f' : ink,
        light === '#fff3d6' ? '#eee7ff' : light,
        value,
      )
    if (style === 3) {
      if (!lookup.has(hex)) {
        const id = 'paint' + lookup.size
        art.defs += gradient(id, mix(hex, light, 0.24), mix(hex, ink, 0.3))
        lookup.set(hex, 'url(#' + id + ')')
      }
      return lookup.get(hex)!
    }
    if (style === 4)
      return ['#352639', '#8c403c', '#cf5941', '#f39242', '#ffd387', '#fff0ca'][
        Math.min(5, Math.floor(value * 6))
      ]
    if (style === 5) return value > 0.49 ? '#ffffff' : '#161619'
    return hex
  }
  const transform = (s: string) =>
    s.replace(/(fill|stroke|stop-color)="(#[0-9a-f]{6})"/gi, (_, key, hex) => {
      if (style === 3 && key !== 'fill') return key + '="' + hex + '"'
      if (style === 1 && key === 'stroke') return 'stroke="#1b232b"'
      return key + '="' + paint(hex) + '"'
    })
  if (style === 1 || style === 5) art.defs = gradient('sky', '#ffffff', '#ffffff')
  else if (style !== 3) art.defs = transform(art.defs || '')
  art.layers = art.layers.map((layer) => {
    let body = transform(layer.body)
    if (style === 1 || style === 5) {
      const width = layer.name === layer.name.toLowerCase() ? 0.2 : 3
      body = body.replace(/<(path|circle|rect|ellipse) [^>]+>/g, (tag) => {
        if (!tag.includes('fill="#') || tag.includes('stroke=')) return tag
        const color = style === 1 ? '#1b232b' : tag.includes('#ffffff') ? '#161619' : '#ffffff'
        return tag.replace(' ', ` stroke="${color}" stroke-width="${width}" `)
      })
    }
    return { ...layer, body }
  })
  return art
}

export function draw(
  prompt: string,
  style: number,
  ratio: string,
  colors: string[],
  seed: number,
  subjects: Subject[] = [],
  credit = '',
): Drawing {
  const [width, height] = ratios[ratio]
  const rnd = seeded(seed)
  const [ink, blue, aqua, red, gold, light] = colors
  const has = (re: RegExp) => re.test(prompt.toLowerCase())
  const tower = has(/light\s?house|beacon/)
  const cabin = has(/cabin|\bhut\b|cottage|chalet/)
  const alpine = !tower && (cabin || has(/mountain|alpine|lake|peaks?|forest|pine trees?/))
  const city = has(/\bcity\b|skyline|urban|skyscraper/)
  const sea = tower || has(/coast|nautical|ocean|beach|sail|island|\bsea\b|waves?|boat|shore/)
  const night = has(/night|moon|midnight|space|galaxy|stars/)
  const landscape = alpine || city || sea
  const layers: Layer[] = []
  function add(name: string, body: string) {
    if (body) layers.push({ name, body })
  }
  const shift = seed === 0 ? 0 : Math.floor(rnd() * 135 - 70)
  const flip = seed % 2 === 1
  const sun = seed === 0 ? 729 : Math.round(617 + rnd() * 190)
  if (landscape) {
    add('Sky', sky(colors, rnd, night, sun, tower, !has(/clear sky|cloudless/)))
    if (!night && !has(/no birds|without birds|no seagulls/)) add('Birds', birds(ink, rnd))
    if (city) add('Skyline', skyline(colors, rnd))
    else if (alpine) add('Alpine lake', mountain(colors, rnd, cabin))
    else {
      add('Horizon', distant(colors))
      add('Ocean', ocean(colors, rnd))
      if ((!subjects.length || tower || has(/boat|sail/)) && !has(/no boats?|without (a )?boats?/))
        add(
          'Sailboat',
          tower ? sail(colors, 792 + shift, 631, 0.59) : sail(colors, 440 + shift, 693, 3.41),
        )
      if (tower) {
        add('Lighthouse', g(lighthouse(colors), shift * 0.46, 0))
        add('Cottage', house(colors, 151 + shift * 0.36, 554, 0.83))
        add('Cliffs and surf', headland(colors, rnd))
      }
    }
    if (!city && !has(/no flowers|without flowers/)) add('Wildflowers', flowers(colors, rnd))
    if (flip)
      for (const l of layers)
        l.body = '<g transform="translate(1000 0) scale(-1 1)">' + l.body + '</g>'
  } else if (night) {
    add(
      'Space',
      rect(ink, -500, -500, 2000, 2000) +
        dot(blue, 500, 500, 398) +
        repeat(160, () =>
          dot(
            light,
            Math.round(rnd() * 1870 - 435),
            Math.round(rnd() * 1800 - 400),
            Math.round(1 + rnd() * 4),
          ),
        ) +
        dot(gold, 158, 261, 57) +
        dot(red, 801, 744, 100) +
        line(aqua, 13, 'M677 759Q607 813 791 764T905 711'),
    )
  } else if (has(/desert|dune/)) {
    add(
      'Desert',
      sky(colors, rnd, false, sun, false, true) +
        p(red, 'M-480 451Q278 625 519 531T1510 411V1400H-480Z') +
        p(gold, 'M-500 523L1510 872V1400H-500Z') +
        p(ink, 'M-500 1003Q480 844 1510 702V1400H-500Z'),
    )
  } else add('Backdrop', ornaments(colors, rnd))
  subjects.forEach(({ name, body }, i) => {
    const three = subjects.length === 3
    const pair = subjects.length === 2
    const vertical =
      pair &&
      has(/\b(above|below|over|underneath|stacked|under)\b/) &&
      !has(/\b(under|over) (a |the )?(sky|stars|moon|forest|city|sea|mountain)/)
    const reverse = pair && (vertical ? has(/\b(below|under|underneath)\b/) : has(/\bright of\b/))
    const pos = reverse ? 1 - i : i
    const size = landscape ? (three ? 6.6 : pair ? 8.5 : 13) : three ? 9.8 : pair ? 11 : 18
    const gap = landscape ? 145 : 189
    let x = 500,
      y = landscape ? 579 : 500
    if (three) {
      x += [0, -gap, gap][i]
      y += (i ? 1 : -1) * (landscape ? 120 : 164)
    } else if (pair) {
      if (vertical) y += pos ? gap : -gap
      else {
        x += pos ? gap : -gap
        y += (seed % 2 ? 1 : -1) * (pos ? 44 : -44)
      }
    } else if (has(/\bon the left\b|\bleft side\b/)) x -= 125
    else if (has(/\bon the right\b|\bright side\b/)) x += 125
    if (landscape) x += shift * 0.6
    add(
      name,
      g(g(body, -16 * size, -16 * size, size), x, y, 1, seed ? Math.round(rnd() * 28 - 14) : 0),
    )
  })
  const w = Math.max((width / height) * 1000, landscape ? 730 : 1000),
    h = (w * height) / width
  const x = (1000 - w) / 2 + (tower && w < 1000 ? (flip ? 20 : -20) : 0)
  const top = (1000 - h) / 2
  const bg = night ? ink : has(/sunrise|dawn/) ? mix(aqua, light, 0.4) : mix(red, gold, 0.45)
  const bottom = night ? blue : mix(gold, light, 0.55)
  return styleArt(
    {
      width,
      height,
      layers,
      credit,
      viewBox: [x, top, w, h].join(' '),
      defs: gradient('sky', bg, bottom),
    },
    style,
    colors,
  )
}
