export const scenes = [
  { name: 'Little Steps', caption: 'A little girl sets out with her parents and two little brothers.' },
  { name: 'The School Years', caption: 'School friends, two brothers, and the long way home together.' },
  { name: 'A Day for Two', caption: 'On her wedding day, she takes his hand and they begin a life together.' },
  { name: 'A Family of Her Own', caption: 'Now she walks beside her own child, with the whole family close by.' },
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
    { x: 46, size: 1.06, outfit: 'groom', colour: '#31465e' },
    { x: 0, size: 1, outfit: 'bride', colour: '#ba455d', skirt: true },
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
]

export const chapterLabels = [
  ' Mummmy as a little girl with her parents and two little brothers',
  ' Mummmy in school with two friends and her two brothers',
  ' Mummmy and her husband on their wedding day',
  ' Mummmy, her child, and the whole family',
]

