const synonyms: Record<string, string> = {
  'puppy-dog': 'dog-face',
  mountains: 'mountain',
  designer: 'artist',
  developer: 'technologist',
  'coffee-cup': 'hot-beverage',
  mug: 'hot-beverage',
  'space-ship': 'rocket',
  owl: 'owl',
  'sports-car': 'racing-car',
  globe: 'globe-showing-europe-africa',
  sailer: 'sailboat',
  blossom: 'blossom',
  plant: 'potted-plant',
  photographer: 'camera',
  moon: 'crescent-moon',
  canine: 'dog',
  feline: 'cat',
  puppies: 'dog-face',
  rainforest: 'palm-tree',
  car: 'automobile',
  'race-car': 'racing-car',
  truck: 'delivery-truck',
  bike: 'bicycle',
  apple: 'red-apple',
  orange: 'tangerine',
  coffee: 'hot-beverage',
  'cup-of-coffee': 'hot-beverage',
  tea: 'teacup-without-handle',
  kitten: 'cat-face',
  puppy: 'dog-face',
  tree: 'deciduous-tree',
  pine: 'evergreen-tree',
  palm: 'palm-tree',
  flower: 'hibiscus',
  planet: 'ringed-planet',
  spaceship: 'rocket',
  'rocket-ship': 'rocket',
  rain: 'cloud-with-rain',
  building: 'office-building',
  island: 'desert-island',
  burger: 'hamburger',
  fish: 'tropical-fish',
  fruit: 'red-apple',
  shoe: 'running-shoe',
  phone: 'mobile-phone',
  train: 'locomotive',
  lightbulb: 'light-bulb',
  plane: 'airplane',
  pirate: 'pirate-flag',
  boat: 'sailboat',
  heart: 'red-heart',
  computer: 'laptop',
  hat: 'top-hat',
  balloon: 'balloon',
  music: 'musical-notes',
  paint: 'artist-palette',
  dinosaur: 't-rex',
  book: 'open-book',
}
const scenery =
  /\b(light\s?house|beacon|cabin|hut|cottage|chalet|mountains?|alpine|lake|peaks?|forest|pine trees?|city|skyline|urban|skyscrapers?|coast|coastal|nautical|ocean|beach|sail|sailboats?|sailing|sea|waves?|boats?|shore|desert|dunes?)\b/
const backdrop = new Set(
  'lighthouse light house cabin hut cottage mountain snow-capped-mountain sunrise-over-mountains forest pine evergreen-tree deciduous-tree tree city cityscape night-with-stars sunset sunrise beach-with-umbrella ocean wave water-wave sailboat boat desert sun moon crescent-moon new-moon cloud bird stars star sparkles flower hibiscus palm-tree'.split(
    ' ',
  ),
)
const ignore = new Set(
  'red orange white black blue green yellow pink purple brown gold light small large medium dark on at in a an the and with no up flat vector hot illustration of or as to for sky from over by under out background front back right left top end new art cool'.split(
    ' ',
  ),
)
export function match(prompt: string, available: Set<string>) {
  const phrase = prompt
    .toLowerCase()
    .replace(/\b(?:without|no)\s+(?:(?:a|any|the|an)\s+)?[a-z-]+/g, ' ')
  const scene = scenery.test(phrase)
  const words = phrase.match(/[a-z0-9]+/g) || []
  const names: string[] = []
  for (let i = 0; i < words.length && names.length < 3; i++) {
    for (let n = Math.min(4, words.length - i); n > 0; n--) {
      const part = words.slice(i, i + n).join('-')
      if (ignore.has(part)) continue
      const key = [part, part.replace(/s$/, '')]
        .map((k) => (Object.hasOwn(synonyms, k) ? synonyms[k] : k))
        .find((k) => available.has(k))
      if (!key) continue
      if (
        !names.includes(key) &&
        !(scene && backdrop.has(key)) &&
        !(names.length && /^(star|sparkles|ringed-planet|sun|crescent-moon|cloud)$/.test(key))
      )
        names.push(key)
      i += n - 1
      break
    }
  }
  const setting = !scene
    ? /\b(space|stars|night|galaxy|moon)\b/.test(phrase)
      ? 'Space'
      : ''
    : /city|urban|skyscraper|skyline/.test(phrase)
      ? 'City'
      : /light\s?house|beacon/.test(phrase)
        ? 'Lighthouse'
        : /cabin|hut|cottage|chalet/.test(phrase)
          ? 'Cabin'
          : /mountain|alpine|lake|peaks?|forest|pine trees?/.test(phrase)
            ? 'Alpine lake'
            : /desert|dune/.test(phrase)
              ? 'Desert'
              : 'Coast'
  return { scene, names, setting }
}
