import { dot, g, p, line, rect, repeat, mix, ratios, type Layer } from './art.ts'
import { styleArt } from './scenes.ts'
export const cityBriefs = [
  [
    'On the move',
    'A cyclist riding with a basket of flowers',
    /\b(cyclist|bicyclist|cycling|riding (?:a |my |her |his )?(?:bike|bicycle))\b/i,
  ],
  ['Lagos express', 'A yellow danfo bus in Lagos', /\b(danfo|minibus|lagos bus|yellow bus)\b/i],
  [
    'In focus',
    'A vintage film camera and instant photographs',
    /\b(film camera|vintage camera|polaroid|retro camera|instant camera|photography)\b/i,
  ],
  [
    'Coffee break',
    'A latte in a ceramic mug and two coffee beans',
    /\b(latte|cappuccino|coffee beans|espresso|coffee break)\b/i,
  ],
  [
    'On repeat',
    'A vinyl record on a turntable',
    /\b(turntable|vinyl|record player|dj set|gramophone)\b/i,
  ],
  [
    'Slow growth',
    'A monstera in a hand-painted pot',
    /\b(monstera|houseplant|indoor plant|potted plants?|botanical)\b/i,
  ],
] as const
export const citrus = ['#162e37', '#147970', '#9edccc', '#f5583c', '#ffb735', '#fff3d7']
export const cityIndex = (s: string) => cityBriefs.findIndex(([, , re]) => re.test(s))
export function cityArt(
  prompt: string,
  style: number,
  ratio: string,
  colors: string[],
  seed: number,
) {
  const [ink, green, mint, red, gold, paper] = colors
  const soft = mix(mint, paper, 0.49),
    white = '#ffffff'
  const [width, height] = ratios[ratio]
  const w = Math.max(1000, (1000 * width) / height),
    h = Math.max(1000, (1000 * height) / width)
  const layers: Layer[] = []
  const k = cityIndex(prompt),
    v = seed % 4,
    flip = v % 2,
    tilt = [-10, 9, -4, 15][v]
  const add = (name: string, body: string) => layers.push({ name, body })
  const box = (fill: string, x: number, y: number, w: number, h: number, r = 14) =>
    '<rect fill="' +
    fill +
    '" x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '"/>'
  const ring = (c: string, r: number, b: number) =>
    '<circle fill="none" stroke="' + c + '" stroke-width="' + b + '" r="' + r + '"/>'
  const flash = (x: number, y: number, s: number, c = gold) =>
    g(p(c, 'M0-54Q5-4 48 0Q4 4 0 54Q-4 4-48 0Q-4-4 0-54'), x, y, s)
  const mirror = (body: string) =>
    flip ? '<g transform="translate(1000 0) scale(-1 1)">' + body + '</g>' : body
  add('Background', rect(paper, -510, -510, 2020, 2020))
  add('Halo', v < 2 ? dot(soft, 500, 500, 375) : box(soft, 110, 145, 780, 710, 200))
  if (k < 2) {
    add('Sun', dot(gold, flip ? 258 : 742, 268, v < 2 ? 105 : 80))
    add(
      'City',
      repeat(13, (i) => {
        const y = [505, 454, 393, 511, 292, 384, 326, 483, 376, 451, 411, 379, 511][i]
        return (
          rect(mint, 96 + i * 62, y, 62, 608 - y) +
          repeat(6, (j) =>
            rect(soft, 107 + i * 62 + (j % 2) * 19, y + 20 + Math.floor(j / 2) * 24, 9, 13),
          )
        )
      }) +
        line(ink, 8, 'M67 831H930') +
        line(green, 6, 'M165 859H365M390 859H440M625 859H790'),
    )
    if (k === 0) {
      const tire =
        ring(ink, 146, 19) +
        ring(paper, 134, 4) +
        repeat(10, (i) => g(line(green, 2.8, 'M0-132V132'), 0, 0, 1, i * 18)) +
        dot(ink, 0, 0, 20)
      add('Wheels', g(tire, 240, 674) + g(tire, 762, 674))
      add(
        'Back leg',
        p(ink, 'M367 415Q440 396 609 491Q648 509 625 555L541 682L486 661L524 540L362 499Z') +
          p(red, 'M488 650L545 668L579 701Q595 719 576 721L462 700Z'),
      )
      add(
        'Frame',
        line(red, 21, 'M240 674L394 504H674L466 676H240M466 676L357 413M762 674L650 419') +
          line(ink, 17, 'M662 449L640 385H711M309 424H389') +
          dot(ink, 466, 676, 40) +
          line(paper, 7, 'M466 676L428 730'),
      )
      const skin = '#a44c32',
        deep = '#713122'
      add(
        'Rider',
        p(
          green,
          'M347 371Q325 437 394 482L479 532L389 689L448 711L572 531Q589 501 550 476L439 388Z',
        ) +
          p(ink, 'M379 421L531 521L416 700L452 712L572 532Q590 500 555 479L442 400Z') +
          p(skin, 'M400 671L457 691L424 739L377 723Z') +
          p(gold, 'M374 704L427 724Q480 721 475 757L349 738Z') +
          line(ink, 7, 'M350 738L478 758') +
          p(deep, 'M469 236L512 177L555 224L513 267Z') +
          dot(ink, 506, 141, 58) +
          dot(ink, 424, 162, 45) +
          dot(ink, 390, 138, 37) +
          p(skin, 'M521 128Q583 98 597 167L612 184L595 192Q588 238 552 217L513 183Z') +
          p(ink, 'M493 179Q488 99 538 91Q577 88 596 128L541 155L535 188Z') +
          dot(skin, 537, 178, 12) +
          dot(ink, 579, 167, 4) +
          line(ink, 3, 'M574 199q6 6 14 2') +
          dot(gold, 537, 193, 8) +
          p(red, 'M311 389Q375 223 472 211Q533 222 537 279L456 431Q407 391 311 389Z') +
          p(gold, 'M465 219Q395 260 308 216L225 211L264 181Q349 162 465 219Z') +
          line(skin, 33, 'M514 278L550 371L688 379') +
          p(gold, 'M443 275Q490 198 532 244L561 310L485 342Z') +
          line(ink, 4, 'M481 330L552 298M412 341L445 299') +
          dot(skin, 696, 382, 21),
      )
      if (!/without flowers|no flowers/i.test(prompt))
        add(
          'Bouquet',
          repeat(5, (i) =>
            g(
              line(green, 5, 'M0 0V-88') +
                p(green, 'M0-11Q-36-13-38-63Q0-50 0-11') +
                repeat(6, (j) => g(dot([red, paper, gold][i % 3], 0, -16, 14), 0, -88, 1, j * 60)) +
                dot(ink, 0, -88, 12),
              775,
              405,
              0.84 + (i % 3) * 0.22,
              i * 25 - 45,
            ),
          ) +
            p(gold, 'M688 397H862L832 498H714Z') +
            line(ink, 7, 'M688 397H862M711 419H842M739 428L749 481M779 428V481M819 428L810 481'),
        )
    } else {
      add(
        'Bodywork',
        box(ink, 80, 325, 840, 424, 60) +
          box(gold, 78, 310, 835, 411, 57) +
          p(gold, 'M819 317L882 491H940V689H868Z') +
          box(ink, 66, 665, 893, 49, 16) +
          rect(ink, 78, 549, 862, 18) +
          rect(ink, 78, 579, 862, 7),
      )
      add(
        'Windows',
        repeat(
          4,
          (i) =>
            box(ink, 104 + i * 151, 361, 136, 155, 15) +
            p(green, 'M' + (118 + i * 151) + ' 498v-122h108Z') +
            line(mint, 6, 'M' + (126 + i * 151) + ' 431l31-42'),
        ) +
          p(ink, 'M714 360H864L928 517H714Z') +
          p(green, 'M733 376H846L789 498H733Z') +
          line(ink, 6, 'M708 329V656M272 329V656') +
          box(ink, 659, 602, 31, 11, 4) +
          box(paper, 877, 605, 63, 44) +
          box(red, 78, 603, 32, 42),
      )
      const wheel =
        dot(ink, 0, 0, 105) + dot(paper, 0, 0, 60) + dot(green, 0, 0, 45) + dot(mint, 0, 0, 17)
      add('Wheels', g(wheel, 266, 720) + g(wheel, 757, 720))
      add(
        'Roof rack',
        line(ink, 10, 'M107 294H677M141 290V310M642 290V310') +
          box(red, 153, 220, 230, 69) +
          box(green, 365, 180, 231, 109) +
          line(ink, 10, 'M420 181V283M536 181V283M447 179V159H502V179') +
          dot(gold, 483, 231, 24),
      )
    }
    if (flip) for (const l of layers.slice(3)) l.body = mirror(l.body)
  } else {
    const item = (name: string, body: string) => add(name, g(body, 500, 500, 1, tilt))
    if (k === 2) {
      add(
        'Photo',
        g(
          box(ink, -145, -170, 305, 360) +
            box(white, -150, -181, 300, 358) +
            rect(mint, -130, -157, 260, 253) +
            dot(gold, 44, -85, 45) +
            p(green, 'M-130 0L-36-82L26 5L81-39L130 21V96H-130Z'),
          flip ? 231 : 763,
          302,
          0.92,
          flip ? -22 : 21,
        ),
      )
      item(
        'Camera',
        box(ink, -327, -173, 666, 418, 54) +
          box(green, -332, -194, 662, 414, 48) +
          box(ink, -254, -228, 115, 39) +
          box(white, -332, -197, 662, 121, 35) +
          rect(white, -332, -113, 662, 36) +
          box(ink, -99, -246, 199, 68, 20) +
          box(ink, 160, -167, 120, 59, 8) +
          rect(mint, 174, -157, 51, 40) +
          dot(red, -257, -136, 25),
      )
      item(
        'Lens',
        dot(ink, 7, 48, 198) +
          dot(paper, 0, 32, 186) +
          dot(ink, 0, 32, 163) +
          dot(green, 0, 32, 126) +
          dot(ink, 0, 32, 85) +
          dot(mint, 54, -31, 38) +
          dot(white, 8, -69, 13),
      )
      item('Flash', flash(-253, 150, 0.64, paper) + flash(146, 230, 0.97, red))
    } else if (k === 3) {
      item(
        'Saucer',
        '<ellipse fill="' +
          ink +
          '" rx="359" ry="104" cy="233"/><ellipse fill="' +
          green +
          '" rx="368" ry="98" cy="215"/><ellipse fill="' +
          mint +
          '" rx="282" ry="62" cy="219"/>',
      )
      item(
        'Ceramic',
        line(red, 49, 'M205-72C408-180 417 120 160 117') +
          p(red, 'M-270-122Q-267 204-101 232H83Q226 192 226-122Z') +
          p(gold, 'M-260-43Q-207 227-53 211Q-139 158-151-9Z') +
          flash(57, 120, 1, paper),
      )
      item(
        'Latte',
        '<ellipse fill="' +
          paper +
          '" rx="249" ry="102" cx="-22" cy="-116"/><ellipse fill="' +
          ink +
          '" rx="218" ry="76" cx="-22" cy="-110"/>' +
          repeat(3, (i) =>
            g(
              p(paper, 'M0 30C-214-27-49-62 0-14C49-62 214-27 0 30Z'),
              -22,
              -74 - i * 26,
              1 - i * 0.19,
            ),
          ),
      )
      const bean = dot(ink, 0, 0, 57) + line(paper, 5, 'M-15-52C62 12-63-6 12 53')
      add('Beans', g(bean, 177, 747, 0.86, 41) + g(bean, 265, 797, 0.7, -40))
    } else if (k === 4) {
      item(
        'Deck',
        box(ink, -349, -288, 708, 601, 45) +
          box(green, -356, -295, 705, 587, 43) +
          box(mint, -327, -269, 647, 530, 24),
      )
      item(
        'Vinyl',
        dot(ink, -69, 0, 232) +
          repeat(9, (i) => g(ring('#423b56', 116 + 12 * i, 3), -69, 0)) +
          dot(red, -69, 0, 100) +
          dot(gold, -69, 0, 59) +
          dot(ink, -69, 0, 13),
      )
      item(
        'Tonearm',
        dot(ink, 226, -170, 61) +
          dot(paper, 226, -170, 38) +
          line(ink, 17, 'M226-170L176 51L81 125') +
          line(paper, 9, 'M226-170L176 51L81 125') +
          g(box(red, -49, -21, 98, 45, 5), 85, 130, 1, -36),
      )
      item(
        'Switches',
        dot(red, 249, 198, 33) + box(ink, -299, 183, 73, 30, 5) + dot(paper, -271, 198, 9),
      )
    } else {
      const leaf = (color: string) =>
        p(color, 'M0 0C-201 50-180-173 0-267C181-173 189 61 0 0') +
        line(ink, 4, 'M0 28V-213M0-54L-77-129M0-93L75-160M0-139L-38-180') +
        p(soft, 'M-135-54L-43-47L-135-85ZM126-106L58-66L118-65Z')
      add(
        'Stems',
        line(ink, 9, 'M499 621Q514 393 434 297M471 603Q391 470 328 443M525 626Q530 391 641 357'),
      )
      add(
        'Foliage',
        g(leaf(green), 416, 322, 1, -19) +
          g(leaf(ink), 317, 455, 0.87, -68) +
          g(leaf(mint), 604, 396, 1.12, 44) +
          g(leaf(green), 534, 561, 1, 76),
      )
      item(
        'Pot',
        p(red, 'M-215 63H215L161 313Q0 352-161 313Z') +
          box(ink, -234, 26, 468, 69) +
          box(gold, -234, 23, 462, 57),
      )
      item(
        'Pattern',
        repeat(5, (i) => flash(-137 + 69 * i, 171, 0.65, paper)) +
          line(ink, 6, 'M-163 257Q0 291 163 257'),
      )
    }
  }
  add(
    'Accents',
    flash(130, 321, 0.86, red) +
      flash(872, flip ? 690 : 244, 0.85, green) +
      dot(red, 793, 116, 13) +
      dot(green, 212, 278, 10),
  )
  return styleArt(
    { width, height, viewBox: [(1000 - w) / 2, (1000 - h) / 2, w, h].join(' '), layers, defs: '' },
    style,
    colors,
  )
}
