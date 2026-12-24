import { p, rect, line, g, dot, opacity, repeat, mix } from './art.ts'

// Artwork is drawn in a 1000-unit square, extending beyond both sides for wide formats.
export function lighthouse([ink, blue, aqua, red, gold, light]: string[]) {
  const shade = mix(blue, light, 0.64),
    dark = mix(red, ink, 0.32)
  const window = (x: number, y: number) =>
    g(
      p(ink, 'M-8 0v-25a8 8 0 0 1 16 0V0Z') +
        rect(gold, -4, -24, 5, 16) +
        rect(ink, -11, -2, 22, 5),
      x,
      y,
    )
  return g(
    // Tapered tower with curved stripe edges
    p(light, 'M-78 4L-43-329H43L78 4Z') +
      p(red, 'M-52-245Q0-255 52-245L61-166Q0-175-61-166ZM-69-86Q0-96 69-86L78 4H-78Z') +
      opacity(p(blue, 'M-78 4L-43-329H-7Q-24-177-5 4Z'), 0.34) +
      opacity(p(ink, 'M-78 4L-43-329H-32L-51 4Z'), 0.28) +
      p(ink, 'M-43-304L-57-326H58L44-314L5-314L-24-302Z') +
      window(8, -262) +
      window(14, -178) +
      window(19, -98) +
      p(ink, 'M-8 3V-40a18 18 0 0 1 36 0V3Z') +
      rect(dark, -2, -38, 23, 41) +
      rect(gold, 13, -19, 4, 4) +
      // Lantern
      rect(ink, -38, -386, 76, 60) +
      rect(gold, -32, -379, 64, 41) +
      rect(light, 0, -379, 32, 41) +
      dot(light, -5, -359, 12) +
      line(ink, 4, 'M-14-385v48M13-385v48') +
      p(red, 'M-46-386Q-39-414 0-423Q39-414 46-386Z') +
      p(dark, 'M-46-386Q-39-414 0-423Q-23-410-22-386Z') +
      p(ink, 'M-53-386H53L46-379H-46ZM-8-420L0-434L8-420Z') +
      line(ink, 4, 'M0-420v-28') +
      dot(ink, 0, -447, 5) +
      rect(ink, -70, -331, 140, 10) +
      line(ink, 4, 'M-65-331V-354Q0-361 65-354V-331M-65-343Q0-350 65-343') +
      repeat(9, (i) => rect(ink, -66 + i * 16, -354, 3, 25)) +
      p(ink, 'M-65-322H-34V-290ZM65-322H34V-290Z'),
    344,
    538,
    0.93,
  )
}

export function house([ink, blue, aqua, red, gold, light]: string[], x = 160, y = 554, s = 1) {
  return g(
    rect(ink, -54, -112, 18, 51) +
      rect(ink, -57, -114, 24, 6) +
      p(light, 'M-101 3V-52L25-54L65-101L110-54V3Z') +
      rect(mix(blue, light, 0.58), -101, -56, 125, 59) +
      p(red, 'M-117-51L-81-101H67L24-51Z') +
      p(ink, 'M-117-56H21L65-107L121-50H109L65-95L27-46H-112Z') +
      rect(ink, 51, -34, 24, 37) +
      rect(red, 55, -30, 16, 33) +
      repeat(
        3,
        (i) => rect(ink, -87 + i * 39, -35, 18, 22) + rect(gold, -84 + i * 39, -32, 11, 15),
      ) +
      dot(ink, 65, -62, 9) +
      dot(gold, 65, -62, 5),
    x,
    y,
    s,
  )
}

export function ocean([ink, blue, aqua, red, gold, light]: string[], rnd: () => number) {
  const mid = mix(blue, aqua, 0.47)
  const glints = repeat(122, () => {
    const y = Math.floor(rnd() * 430),
      x = Math.floor(-360 + rnd() * 1720)
    const w = Math.ceil(5 + rnd() * 68),
      h = 1 + Math.floor(y / 140 + rnd() * 3)
    return g(
      p(
        Math.abs(x - 725) < 60 + rnd() * 130 && y < 130
          ? rnd() < 0.5
            ? light
            : gold
          : rnd() < 0.52
            ? blue
            : light,
        `M0 0l${w} -1l${-w * 0.4} ${h}Z`,
      ),
      x,
      571 + y,
    )
  })
  return (
    rect(aqua, -500, 560, 2000, 720) +
    p(
      mid,
      'M-420 573H1490L1200 597L797 587L921 581L354 591Z M-500 633Q-45 715 492 606L284 646Q812 609 1494 638L851 656L1030 641Q820 638 613 666L687 653L-500 789Z',
    ) +
    p(
      blue,
      'M-500 691Q128 788 551 700Q405 729 452 730C720 733 878 660 1142 678L1520 727L1094 709Q837 708 706 752L744 736C609 785 399 807 218 804L-500 930Z M-500 989C200 975 437 908 581 858C741 800 894 760 1194 775L1500 738V1270H-500Z',
    ) +
    p(
      mid,
      'M360 936C640 871 744 759 1176 810L1521 761L1282 861Q936 880 780 967Q928 887 1019 862Q741 894 530 1011Q631 929 805 874Z',
    ) +
    p(
      aqua,
      'M650 836Q817 760 1216 780Q935 784 806 829L951 793Z M466 918Q737 837 874 837Q691 878 585 939L656 898Z',
    ) +
    glints +
    p(
      light,
      'M470 699Q702 675 794 660Q703 684 652 682L630 689ZM744 734Q886 675 1127 675L1263 700Q1010 667 886 709L905 698Z M582 823Q699 780 803 770L776 767Q855 751 964 763L844 768L875 774Q741 775 582 823Z M932 930Q1083 859 1243 856L1143 882L1172 879Z',
    )
  )
}
export function sail(
  [ink, blue, aqua, red, gold, light]: string[],
  x: number,
  y: number,
  s: number,
) {
  return g(
    p(ink, 'M-57-14Q0-7 54-17L39-1H-38Z') +
      line(ink, 3, 'M7-13V-129') +
      p(light, 'M1-124Q-12-76-50-24L1-22ZM13-100Q45-55 48-26L13-22Z') +
      p(red, 'M7-131L35-122L7-117Z') +
      p(light, 'M-81 1H85L-18 6L23 10H-43L-19 6Z'),
    x,
    y,
    s,
  )
}
export function headland([ink, blue, aqua, red, gold, light]: string[], rnd: () => number) {
  const dusk = mix(blue, ink, 0.55)
  const bushes = (x: number, y: number, s: number) =>
    g(p(ink, 'M-53 7q-6-22 14-19q-2-25 22-18q12-27 28-3q16-9 23 10q21-3 18 21v20h-100Z'), x, y, s)
  const spray = repeat(45, () => {
    const a = rnd() * 3.8
    return dot(
      light,
      Math.round(508 + 92 * Math.cos(a) + rnd() * 65),
      Math.round(777 - 57 * Math.sin(a) - rnd() * 86),
      1 + Math.floor(rnd() * 4),
    )
  })
  return (
    bushes(45, 547, 1.5) +
    bushes(467, 555, 0.8) +
    bushes(225, 543, 0.56) +
    line(ink, 3, 'M403 532l101 13M403 521l101 13') +
    repeat(5, (i) => rect(ink, 407 + 23 * i, 515 + 2 * i, 5, 37)) +
    p(
      ink,
      'M-500 524L55 540L158 546L279 531L382 524L490 540L551 569L527 626L555 669L581 722L563 763L368 830L-500 991Z',
    ) +
    p(
      dusk,
      'M-500 590L85 579L282 552L378 567L422 592L326 612L317 664L242 718L-500 847Z M415 571L517 561L491 594L454 670L451 633L398 675L419 606Z M501 664L527 635L542 698L503 734L520 686L482 727Z',
    ) +
    p(
      blue,
      'M523 564L551 569L527 626L533 645L518 632L490 667L511 604L455 649L497 582Z M446 563L408 599L410 580L357 576Z M-500 579L5 566L201 577L272 568L170 601L-500 656Z M551 665L581 719L558 733L542 717L562 712Z',
    ) +
    p(
      gold,
      'M-500 538L48 533L147 548L279 534L357 528L475 539L544 561L384 545L410 553L301 548L116 570L-500 559Z',
    ) +
    p(
      red,
      'M159 562L277 541L237 552L330 550L187 572L226 562Z M411 547L487 546L551 569L512 574L530 564L496 558L473 559Z',
    ) +
    // White water wrapping the rocks
    p(aqua, 'M339 858Q598 792 588 750L673 706Q621 758 640 763L739 758L586 825L550 845Z') +
    p(
      light,
      'M282 874Q413 830 460 788Q454 740 396 711Q438 712 462 734Q447 698 468 709Q488 712 497 746Q505 722 517 744Q525 724 515 688Q551 705 540 737Q562 714 561 731Q600 703 613 661Q617 698 596 721Q630 694 665 699Q619 713 614 744Q644 715 679 725Q653 731 642 750Q676 738 721 744L620 769L648 768L575 801L613 788Q548 840 473 853L532 821Z',
    ) +
    spray +
    p(aqua, 'M473 822Q548 796 550 756L556 774L582 751L578 767L612 756L570 789L587 787Z') +
    p(
      ink,
      'M-500 731L126 709L310 678L362 694L390 742L431 746L480 777L458 814L359 876L-500 1082Z M624 868L688 831L724 829L768 863L738 874L663 875ZM812 865L836 844L860 844L883 861Z',
    ) +
    p(
      dusk,
      'M215 734L309 678L363 692L380 740L327 780L341 733ZM354 853L424 752L480 778L447 780L421 805L404 799ZM680 843L723 829L768 863L725 857Z',
    ) +
    p(
      blue,
      'M348 701L360 692L389 740L355 772L372 738Z M431 745L480 777L460 804L463 781Z M720 839L723 829L768 863L753 859Z',
    ) +
    p(
      light,
      'M552 875Q683 884 763 868L741 874L850 866L725 884L756 890L626 895L672 886ZM395 961Q512 893 611 904Q546 907 471 940L511 933Z',
    )
  )
}
