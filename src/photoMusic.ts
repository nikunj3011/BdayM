export const instruments = ['Guitar', 'Sitar', 'Piano'] as const
export type Instrument = typeof instruments[number]
export const stepsPerLoop = 32
export const stepSeconds = 60 / 96 / 2

type Note = { pitch: number; strength: number; brightness: number }
export type Phrase = Note[][]

const chords = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
const scale = [60, 62, 64, 65, 67, 69, 71]

export async function photoPhrase(url: string, instrument: Instrument): Promise<Phrase> {
  const image = new Image()
  image.src = url
  await image.decode()

  const canvas = document.createElement('canvas')
  const width = 128
  const height = 64
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image analysis is unavailable.')
  context.drawImage(image, 0, 0, width, height)
  const { data } = context.getImageData(0, 0, width, height)
  const luminance = new Float32Array(width * height)
  let seed = 2166136261
  for (let i = 0; i < data.length; i += 4) {
    const [red, green, blue] = [data[i], data[i + 1], data[i + 2]]
    luminance[i / 4] = (red * .2126 + green * .7152 + blue * .0722) / 255
    for (const value of [red, green, blue]) seed = Math.imul(seed ^ value, 16777619)
  }
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  return Array.from({ length: stepsPerLoop }, (_, step) => {
    let light = 0
    let edges = 0
    let warmth = 0
    const columns = width / stepsPerLoop
    for (let y = 0; y < height; y++) {
      for (let x = step * columns; x < (step + 1) * columns; x++) {
        const index = y * width + x
        light += luminance[index]
        edges += Math.abs(luminance[index] - luminance[y * width + Math.max(0, x - 1)])
        warmth += (data[index * 4] - data[index * 4 + 2]) / 255
      }
    }
    const area = height * columns
    const brightness = light / area
    const detail = Math.min(1, edges / area * 8)
    const color = warmth / area
    const beat = step % 8
    const chord = chords[Math.floor(step / 8)]
    const chance = random()
    const choice = random()
    const tone = Math.min(1, Math.max(0, brightness + color * .35))
    const strength = .45 + brightness * .25 + detail * .25
    let pitches: number[] = []
    if (instrument === 'Piano') {
      if (beat === 0 || (beat === 4 && chance < .55 + detail * .35)) {
        pitches = [chord[0], chord[1] + (choice < .5 ? 12 : 0), chord[2]]
      } else if (beat !== 0 && chance < detail * .25) pitches = [chord[2] + 12]
    } else if (instrument === 'Guitar') {
      if (beat === 0 || beat === 4 || chance < .22 + detail * .52) {
        pitches = [chord[Math.floor(choice * chord.length)] + 12]
      }
    } else if (beat === 0 || chance < .26 + detail * .56) {
      const note = scale[Math.floor(choice * scale.length)]
      pitches = [beat === 0 ? chord[2] + 12 : note + (tone > .48 ? 12 : 0)]
    }
    return pitches.map(pitch => ({ pitch, strength, brightness: tone }))
  })
}

// Each partial has a frequency ratio, amplitude and decay time in seconds.
const partials = {
  Guitar: [[1, 1, .58], [2, .52, .32], [3, .25, .21], [4, .12, .12], [5, .09, .08]],
  Sitar: [[1, .7, .72], [2, .59, .43], [3, .69, .38], [4, .37, .32], [6, .25, .22], [8, .16, .18], [2.005, .16, .85]],
  Piano: [[1, 1, 1.15], [1.002, .24, .96], [2.001, .41, .53], [3.006, .24, .31], [4.014, .15, .16], [5.027, .1, .09]],
}

export function playStep(context: BaseAudioContext, output: AudioNode, instrument: Instrument, notes: Note[], time: number, volume: number) {
  for (const [index, note] of notes.entries()) {
    const start = time + index * .017
    const frequency = 440 * 2 ** ((note.pitch - 69) / 12)
    for (const [ratio, amplitude, decay] of partials[instrument]) {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      const peak = amplitude * note.strength * volume * (ratio > 1.01 ? .35 + note.brightness * .65 : 1)
      const end = start + decay
      oscillator.frequency.value = frequency * ratio
      if (instrument === 'Sitar') {
        oscillator.detune.setValueAtTime(-18, start)
        oscillator.detune.linearRampToValueAtTime(0, start + .045)
      }
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(peak, start + .007)
      envelope.gain.exponentialRampToValueAtTime(Math.min(.0001, peak / 10), end)
      oscillator.connect(envelope).connect(output)
      oscillator.start(start)
      oscillator.stop(end)
    }
  }
}
