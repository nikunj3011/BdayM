export const scenes = [
  { name: 'Little Steps', caption: 'A little girl sets out with her parents and two little brothers.' },
  { name: 'The School Years', caption: 'School friends, two brothers, and the long way home together.' },
  { name: 'A Day for Two', caption: 'On her wedding day, she takes his hand and they begin a life together.' },
  { name: 'A Family of Her Own', caption: 'Now she walks beside her own child, with the whole family close by.' },
  { name: 'His Little Umbrella', caption: 'Her little boy skips through the puddles under his yellow umbrella.' },
  { name: 'All Grown Up', caption: 'She used to bend down to hold his hand. Now she looks up to meet his eyes.' },
  { name: "Her Son's Wedding", caption: "Now it's her son's turn to take a hand and promise a lifetime." },
]

type Outfit = 'child' | 'school' | 'dress' | 'suit' | 'bride' | 'groom'
type Person = { x: number; size: number; outfit: Outfit; colour: string; skirt?: boolean }

export const chapters: Person[][] = [
  [
    { x: -47, size: 1, outfit: 'dress', colour: '#608764' },
    { x: 48, size: 1.07, outfit: 'suit', colour: '#79563e' },
    { x: -81, size: .63, outfit: 'child', colour: '#97704a' },
    { x: 82, size: .54, outfit: 'child', colour: '#4e887e' },
    { x: 0, size: .72, outfit: 'child', colour: '#b84f64', skirt: true },
  ],
  [
    { x: -84, size: .81, outfit: 'school', colour: '#556aaa', skirt: true },
    { x: -42, size: .86, outfit: 'school', colour: '#97704a' },
    { x: 43, size: .77, outfit: 'school', colour: '#4e887e' },
    { x: 84, size: .82, outfit: 'school', colour: '#a1587a', skirt: true },
    { x: 0, size: .87, outfit: 'school', colour: '#ad4c62', skirt: true },
  ],
  [
    { x: -142, size: .94, outfit: 'dress', colour: '#a1587a' },
    { x: -96, size: 1.07, outfit: 'suit', colour: '#79563e' },
    { x: -48, size: 1, outfit: 'dress', colour: '#608764' },
    { x: 0, size: 1, outfit: 'bride', colour: '#ba455d', skirt: true },
    { x: 49, size: 1.06, outfit: 'groom', colour: '#31465e' },
    { x: 98, size: 1.02, outfit: 'suit', colour: '#97704a' },
    { x: 145, size: .98, outfit: 'suit', colour: '#4e887e' },
    { x: 190, size: .94, outfit: 'dress', colour: '#556aaa' },
  ],
  [
    { x: -105, size: .92, outfit: 'dress', colour: '#7a6181' },
    { x: -72, size: .99, outfit: 'suit', colour: '#6c6259' },
    { x: -40, size: .97, outfit: 'suit', colour: '#795e39' },
    { x: 62, size: 1.04, outfit: 'suit', colour: '#41666b' },
    { x: 102, size: .96, outfit: 'suit', colour: '#55738b' },
    { x: 0, size: 1, outfit: 'dress', colour: '#af4b61', skirt: true },
    { x: 27, size: .57, outfit: 'child', colour: '#bf792b' },
  ],
  [
    { x: -55, size: 1.04, outfit: 'suit', colour: '#41666b' },
    { x: 0, size: 1, outfit: 'dress', colour: '#af4b61' },
    { x: 45, size: .67, outfit: 'child', colour: '#bf792b' },
  ],
  [
    { x: -57, size: 1.04, outfit: 'suit', colour: '#41666b' },
    { x: 0, size: 1, outfit: 'dress', colour: '#af4b61' },
    { x: 56, size: 1.1, outfit: 'suit', colour: '#bf792b' },
  ],
  [
    { x: -147, size: .95, outfit: 'suit', colour: '#4e887e' },
    { x: -101, size: 1.02, outfit: 'suit', colour: '#97704a' },
    { x: -52, size: 1.04, outfit: 'suit', colour: '#41666b' },
    { x: 0, size: 1, outfit: 'dress', colour: '#af4b61' },
    { x: 51, size: 1.1, outfit: 'groom', colour: '#dc9839' },
    { x: 101, size: 1, outfit: 'bride', colour: '#c21e41', skirt: true },
    { x: 149, size: .98, outfit: 'dress', colour: '#377fa0' },
    { x: 196, size: 1.03, outfit: 'suit', colour: '#643564' },
  ],
]

export const chapterLabels = [
  'Mummy as a little girl with her parents and two little brothers',
  'Mummy in school with two friends and her two brothers',
  'Mummy and her husband celebrating their wedding with her parents, two brothers and friends',
  'Mummy, her son, and the whole family',
  'Mummy and Daddy with their little boy in the rain',
  'Mummy and Daddy with their grown son',
  'Mummy and Daddy beside their son and his bride, joined by his two uncles and other guests',
]

