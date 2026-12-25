import { dot, g, p, line, repeat, mix, rect, ratios, type Layer } from './art.ts'
import { styleArt } from './scenes.ts'

export const briefs = [
  [
    'Creative flow',
    'A designer wearing headphones working on a laptop with coffee and a plant',
    /\b(designers?|freelancers?|freelancing|remote work|working (?:on|at|from)|coding|programmers?|students?|creators?|developers?|illustrators?|writers?|workspace|home office)\b/i,
  ],
  [
    'Digital payments',
    'Online payments with a floating bank card and gold coins',
    /\b(payments?|credit cards?|banks?|banking|fintech|wallets?|debit|money|savings|finance)\b/i,
  ],
  [
    'Insights',
    'An analytics dashboard tracking growth and revenue',
    /analytics|dashboard|revenue|growth|metrics|chart|statistics|sales data/i,
  ],
  [
    'Inbox',
    'An open envelope with a new message',
    /e-?mail|inbox|envelope|newsletter|message|notification/i,
  ],
  [
    'Security',
    'Account security with a verified shield and padlock',
    /secure|security|shield|privacy|protection|password|verified|login/i,
  ],
  [
    'Online store',
    'Shopping bags and a discount tag for an online store',
    /\b(shopping|e?commerce|stores?|discounts?|retail|checkout)\b/i,
  ],
] as const
export const briefFor = (prompt: string) => briefs.findIndex(([, , re]) => re.test(prompt))
export const orchid = ['#201b39', '#6647dc', '#b6a8ff', '#ff6338', '#ffbe45', '#fff8e9']
function box(color: string, x: number, y: number, w: number, h: number, r = 12) {
  return `<rect fill="${color}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
}

export function studio(
  prompt: string,
  style: number,
  ratio: string,
  colors: string[],
  seed: number,
) {
  const kind = briefFor(prompt)
  const [ink, violet, lilac, red, yellow, paper] = colors
  const white = '#ffffff',
    soft = mix(lilac, white, 0.72),
    shade = mix(red, ink, 0.24)
  const [width, height] = ratios[ratio]
  const w = Math.max(1000, (1000 * width) / height),
    h = (w * height) / width
  const variation = seed % 4,
    flip = variation % 2 === 1
  const layers: Layer[] = []
  function add(name: string, body: string) {
    layers.push({ name, body })
  }
  const star = (x: number, y: number, r: number, c = ink) =>
    g(p(c, 'M0-50Q2-4 44 0Q3 4 0 50Q-4 4-44 0Q-4-4 0-50'), x, y, r / 50)
  const ring = (r: number, c: string, weight: number) =>
    `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${weight}"/>`
  const tick = line(white, 16, 'M-34 0l24 24 46-50')
  const badge = dot(ink, 4, 9, 65) + dot(violet, 0, 0, 65) + tick
  const coin =
    dot(ink, 3, 12, 75) +
    dot(shade, 1, 8, 73) +
    dot(yellow, 0, 0, 74) +
    ring(58, shade, 4) +
    line(ink, 10, 'M21-24C3-42-31-27-20-9C-11 6 23-2 22 17C21 36-8 39-24 24M0-42V43')
  const graph =
    box(ink, -178, -115, 364, 248, 27) +
    box(white, -180, -122, 360, 240, 24) +
    dot(red, -146, -91, 8) +
    dot(yellow, -121, -91, 8) +
    dot(lilac, -96, -91, 8) +
    line(soft, 4, 'M-178-64H177M-145 5H145M-145 47H145M-145 87H145') +
    [35, 54, 46, 78, 65, 108]
      .map((v, i) => box(i === 5 ? red : lilac, -141 + i * 50, 87 - v, 30, v, 5))
      .join('') +
    line(ink, 8, 'M-143 27L-87 0L-27 14L29-21L68-3L141-47M111-48L141-47L134-18')
  const bubble =
    box(ink, -124, -72, 252, 151, 44) +
    p(ink, 'M-45 58L-76 119L12 59Z') +
    repeat(3, (i) => dot(paper, i * 50 - 50, 0, 13))
  const card =
    box(ink, -294, -175, 596, 370, 43) +
    box(violet, -298, -185, 596, 366, 43) +
    p(lilac, 'M-94-185H117Q-32 12 229 181H44Q-171 52-94-185') +
    p(ink, 'M113-185H188Q105 32 298 91V139Q55 63 113-185') +
    box(yellow, -239, -63, 96, 72, 13) +
    line(shade, 3, 'M-239-42h33v-21M-143-19h-33V9M-239-18h33V9M-143-42h-33v-21') +
    dot(paper, 168, -103, 42) +
    dot(red, 215, -103, 42) +
    repeat(12, (i) => dot(white, -231 + i * 24 + Math.floor(i / 4) * 23, 70, 7)) +
    box(paper, -239, 111, 143, 11, 5)
  add('Background', rect(variation === 2 ? soft : paper, -520, -520, 2040, 2040))
  add(
    'Halo',
    variation < 2
      ? dot(soft, 500, 490, 370)
      : box(variation === 2 ? paper : soft, 128, 135, 744, 712, 240),
  )
  if (kind === 0) {
    const skin = '#aa5138',
      deep = '#70312e'
    if (!/without (a )?(window|chart)/i.test(prompt))
      add(
        'Floating panel',
        g(variation < 2 ? graph : bubble, flip ? 775 : 234, 279, 0.82, flip ? 10 : -10),
      )
    const body =
      p(
        ink,
        'M390 360C240 401 266 218 347 184C400 88 589 126 628 248C662 335 612 415 547 427L387 424Z',
      ) +
      dot(ink, 385, 171, 91) +
      dot(ink, 323, 201, 62) +
      dot(ink, 422, 122, 48) +
      line(violet, 6, 'M308 183Q330 121 375 118M319 201Q339 144 400 137M339 212Q353 172 383 170') +
      p(deep, 'M415 316L510 349L531 463L585 526L371 513L382 453Z') +
      p(
        skin,
        'M440 238Q509 189 584 239L611 311Q619 334 641 350Q648 365 612 368Q607 449 557 449C501 448 415 396 421 311Z',
      ) +
      p(ink, 'M395 293Q443 330 498 232Q544 278 613 268L576 191L432 184Z') +
      line(ink, 8, 'M530 300Q545 289 561 298M589 292l12 2') +
      dot(ink, 551, 322, 6) +
      dot(ink, 598, 319, 5) +
      line(ink, 4, 'M572 318L579 350L567 353M556 377Q567 392 587 378') +
      p('#ff8663', 'M511 344q13-12 29 0q-12 15-29 0') +
      g(ring(34, ink, 5), 546, 327) +
      g(ring(31, ink, 5), 621, 321) +
      line(ink, 5, 'M580 321L590 320M512 320L444 306') +
      p(red, 'M198 795Q190 651 256 534Q284 472 388 448Q465 512 528 456Q626 468 681 591L777 798Z') +
      p(shade, 'M247 791L357 563L382 697L445 800ZM530 456Q568 514 509 540L475 487Z') +
      line(ink, 5, 'M366 461Q451 568 545 473M339 606l30-55M356 577l25 62') +
      line(violet, 23, 'M383 310C346 99 545 88 591 205') +
      line(lilac, 7, 'M377 293C344 141 503 86 568 176') +
      dot(ink, 404, 334, 73) +
      dot(violet, 396, 330, 67) +
      dot(lilac, 386, 325, 48) +
      dot(violet, 386, 325, 29) +
      line(ink, 6, 'M406 398C408 458 343 458 364 549C393 677 257 641 286 795') +
      p(red, 'M194 773Q208 686 294 650L424 704L396 800H206Z') +
      p(skin, 'M359 740L438 712L521 737L542 780L373 791Z') +
      line(deep, 5, 'M450 742l48 28M474 734l43 25') +
      p(shade, 'M336 727L365 717L397 790L357 796Z') +
      line(ink, 5, 'M240 693L300 672L347 697M317 665L292 659')
    add('Creative', flip ? '<g transform="translate(1000 0) scale(-1 1)">' + body + '</g>' : body)
    const plant =
      repeat(6, (i) =>
        g(
          p(i % 2 ? ink : violet, 'M0 5Q-38-65 0-146Q38-65 0 5') + line(lilac, 2, 'M0 4V-90'),
          0,
          0,
          0.65 + (i % 3) * 0.21,
          i * 29 - 70,
        ),
      ) +
      p(lilac, 'M-66 0H66L45 109H-44Z') +
      box(ink, -71, -8, 142, 18, 6)
    if (!/no plant|without a plant/i.test(prompt))
      add('Plant', g(plant, flip ? 879 : 121, 700, 0.88))
    add(
      'Laptop',
      g(
        (flip ? '<g transform="translate(1000 0) scale(-1 1)">' : '<g>') +
          p(ink, 'M482 778L545 522Q549 508 569 508H886Q905 509 899 532L830 791Z') +
          p(violet, 'M508 779L572 519H887L822 779Z') +
          p(lilac, 'M571 519H887L882 535H568Z') +
          box(ink, 391, 772, 444, 24, 11) +
          star(701, 648, 47, paper) +
          '</g>',
      ),
    )
    if (!/no coffee|without coffee/i.test(prompt))
      add(
        'Coffee',
        g(
          line(ink, 14, 'M38-90Q103-95 85-56Q76-33 45-36') +
            box(yellow, -55, -114, 109, 113, 22) +
            line(ink, 5, 'M-43-94H45') +
            line(violet, 5, 'M-15-138q-14-15 1-32t0-31M13-135q-10-14 1-27'),
          flip ? 290 : 255,
          796,
          0.85,
        ),
      )
    add('Desk', box(ink, 45, 795, 910, 18, 9) + box(violet, 155, 821, 688, 7, 3))
    add(
      'Accents',
      star(735, 169, 38, red) +
        star(851, 355, 48, yellow) +
        star(152, 494, 35, violet) +
        dot(red, 801, 254, 12),
    )
  } else {
    const shield =
      p(ink, 'M0-282Q114-199 254-194V-13Q247 169 0 300Q-247 169-254-13V-194Q-114-199 0-282') +
      p(violet, 'M0-280Q114-206 242-201V-26Q227 166 0 274Q-234 151-243-27V-200Q-98-212 0-280') +
      p(lilac, 'M0-236Q-71-189-203-168V-32Q-182 132 0 225Z') +
      line(ink, 42, 'M-76 0V-54a76 76 0 1 1 152 0V0') +
      box(yellow, -117, -38, 234, 167, 30) +
      dot(ink, 0, 29, 24) +
      box(ink, -9, 30, 18, 57)
    const envelope =
      box(ink, -289, -111, 578, 325, 26) +
      p(violet, 'M-289-115L-25-297Q0-316 22-297L289-115V169H-289Z') +
      box(white, -212, -226, 424, 361, 18) +
      dot(red, -146, -153, 31) +
      box(ink, -84, -164, 224, 20) +
      repeat(3, (i) => box(lilac, -171, -89 + 46 * i, 339 - i * 28, 15)) +
      p(yellow, 'M-289-113L0 59L289-113V191H-289Z') +
      p(red, 'M-289 191L0-10L289 191Z')
    const bag =
      line(ink, 32, 'M-117-121V-199a117 117 0 1 1 234 0v78') +
      p(ink, 'M-201-153H219L274 245H-237Z') +
      p(violet, 'M-214-163H205L232 230H-247Z') +
      p(lilac, 'M-214-163L-155 230H-247Z') +
      line(paper, 18, 'M-98-113Q0 99 103-113') +
      dot(yellow, -98, -113, 18) +
      dot(yellow, 103, -113, 18)
    add(
      'Orbit',
      g(
        '<ellipse rx="442" ry="161" stroke="' +
          ink +
          '" fill="none" stroke-width="3" stroke-dasharray="10 12"/>',
        500,
        504,
        1,
        flip ? 32 : -32,
      ),
    )
    const hero = [card, graph, envelope, shield, bag][kind - 1]
    add(briefs[kind][0], g(hero, 500, 490, kind === 2 ? 1.64 : 1, [-12, 9, -5, 13][variation]))
    const sale =
      dot(red, 0, 0, 91) +
      line(paper, 13, 'M-30 44L29-42') +
      dot(paper, -31, -25, 14) +
      dot(paper, 31, 25, 14)
    add(
      'Top detail',
      g(
        [graph, coin, bubble, badge, sale][kind - 1],
        flip ? 241 : 738,
        240,
        kind === 1 ? 0.73 : 1.04,
        flip ? -12 : 12,
      ),
    )
    add(
      'Bottom detail',
      g(
        [coin, badge, badge, coin, card][kind - 1],
        flip ? 752 : 253,
        724,
        kind === 5 ? 0.45 : 1.27,
        flip ? 21 : -16,
      ),
    )
    add(
      'Accents',
      star(100, 452, 41, red) +
        star(879, 599, 56, violet) +
        star(flip ? 706 : 284, 182, 48, yellow) +
        star(530, 817, 28, ink) +
        dot(red, 770, 798, 16) +
        dot(violet, 143, 301, 13),
    )
  }
  return styleArt(
    { width, height, layers, viewBox: [(1000 - w) / 2, (1000 - h) / 2, w, h].join(' '), defs: '' },
    style,
    colors,
  )
}
