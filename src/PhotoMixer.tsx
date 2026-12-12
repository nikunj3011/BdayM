import { useEffect, useRef, useState } from 'react'
import { instruments, photoPhrase, playStep, stepSeconds, stepsPerLoop } from './photoMusic'
import type { Instrument, Phrase } from './photoMusic'

type Track = {
  id: string
  image: string
  instrument: Instrument
  phrase: Phrase
  enabled: boolean
  volume: number
  uploaded?: boolean
}

export function PhotoMixer() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [instrument, setInstrument] = useState<Instrument>('Guitar')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(-1)
  const currentTracks = useRef(tracks)
  const stopPlayback = useRef<(() => void) | null>(null)
  const uploads = useRef(new Set<string>())

  useEffect(() => { currentTracks.current = tracks }, [tracks])

  useEffect(() => {
    let active = true
    void Promise.all(instruments.map(async instrument => {
      const id = instrument.toLowerCase()
      const image = import.meta.env.BASE_URL + 'instruments/' + id + '.jpg'
      const phrase = await photoPhrase(image, instrument)
      return { id, image, instrument, phrase, volume: .8, enabled: true }
    })).then(samples => {
      if (active) setTracks(existing => [...samples, ...existing])
    }).catch(() => {
      if (active) setMessage('The sample photos could not load. You can still add a photo.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    const objectUrls = uploads.current
    return () => {
      active = false
      stopPlayback.current?.()
      objectUrls.forEach(url => URL.revokeObjectURL(url))
      objectUrls.clear()
    }
  }, [])

  async function addPhoto(file: File) {
    setAdding(true)
    setMessage('')
    const image = URL.createObjectURL(file)
    uploads.current.add(image)
    try {
      const phrase = await photoPhrase(image, instrument)
      if (uploads.current.has(image)) {
        setTracks(existing => [...existing, {
          id: image, image, instrument, phrase, enabled: true, volume: .8, uploaded: true,
        }])
        setMessage(playing ? 'Photo added. Its phrase joins on the next bar.' : 'Photo added to the mix.')
      }
    } catch {
      const active = uploads.current.delete(image)
      URL.revokeObjectURL(image)
      if (active) setMessage('This photo could not be opened. Try a JPEG, PNG, or WebP.')
    } finally {
      setAdding(false)
    }
  }

  function changeTrack(id: string, changes: Partial<Pick<Track, 'volume' | 'enabled'>>) {
    setTracks(existing => existing.map(track => track.id === id ? { ...track, ...changes } : track))
  }

  async function togglePlayback() {
    if (stopPlayback.current) {
      stopPlayback.current()
      setPlaying(false)
      setStep(-1)
      return
    }
    let context: AudioContext | undefined
    try {
      context = new AudioContext()
      const audio = context
      const output = audio.createDynamicsCompressor()
      output.threshold.value = -15
      output.connect(audio.destination)
      let timer = 0
      let frame = 0
      let active = true
      stopPlayback.current = () => {
        stopPlayback.current = null
        active = false
        window.clearInterval(timer)
        window.cancelAnimationFrame(frame)
        void audio.close().catch(() => {})
      }
      await audio.resume()
      if (!active) return
      const start = audio.currentTime + .08
      let position = 0
      let barTracks = new Set<string>()
      const collectLayers = () => new Set(currentTracks.current.map(track => track.id))
      function schedule() {
        // Skip past notes if browser throttling delayed the timer.
        if (start + position * stepSeconds < audio.currentTime) {
          position = Math.ceil((audio.currentTime - start) / stepSeconds)
          barTracks = collectLayers()
        }
        while (start + position * stepSeconds < audio.currentTime + .13) {
          if (position % 8 === 0) barTracks = collectLayers()
          const layers = currentTracks.current.filter(track => track.enabled && track.volume > 0 && barTracks.has(track.id))
          const slot = position % stepsPerLoop
          for (const track of layers) {
            const volume = track.volume * .16 / Math.sqrt(layers.length)
            playStep(audio, output, track.instrument, track.phrase[slot], start + position * stepSeconds, volume)
          }
          position++
        }
      }
      let displayed = -1
      function updatePlayhead() {
        const slot = Math.max(0, Math.floor((audio.currentTime - start) / stepSeconds)) % stepsPerLoop
        if (slot !== displayed) {
          displayed = slot
          setStep(slot)
        }
        frame = window.requestAnimationFrame(updatePlayhead)
      }
      schedule()
      timer = window.setInterval(schedule, 25)
      frame = window.requestAnimationFrame(updatePlayhead)
      setPlaying(true)
      setMessage('')
    } catch {
      if (context?.state !== 'closed') stopPlayback.current?.()
      setPlaying(false)
      setMessage('Audio could not start in this browser.')
    }
  }

  return (
    <section className="photo-mixer" aria-labelledby="mixer-heading">
      <header className="mixer-header">
        <div>
          <h2 id="mixer-heading">Make  Mummmy a Song</h2>
          <p>Mix the guitar, sitar, and piano. Add a photo to hear the tune hidden in its pixels.</p>
        </div>
        <button disabled={!tracks.length} onClick={togglePlayback}>{playing ? 'Stop mix' : 'Play mix'}</button>
      </header>
      {loading && <p role="status">Reading the sample photos…</p>}
      <div className="mixer-tracks">
        {tracks.map((track, index) => (
          <article className="mixer-track" key={track.id} aria-label={`${track.instrument} layer ${index + 1}`}>
            <div className="mixer-photo">
              <img src={track.image} alt={track.uploaded ? 'Your photo' : `${track.instrument} sample`} />
              {step >= 0 && track.enabled && track.volume > 0 && (
                <span className={'mixer-playhead' + (track.phrase[step].length ? ' mixer-note' : '')}
                  style={{ left: `${(step + .5) / stepsPerLoop * 100}%` }} aria-hidden="true" />
              )}
            </div>
            <div className="mixer-controls">
              <h3>{track.instrument}</h3>
              <label><input type="checkbox" checked={track.enabled}
                onChange={event => changeTrack(track.id, { enabled: event.currentTarget.checked })} /> In the mix</label>
              <label className="mixer-volume">Volume <input type="range" min="0" max="100"
                value={Math.round(track.volume * 100)}
                onChange={event => changeTrack(track.id, { volume: Number(event.currentTarget.value) / 100 })} /></label>
              {track.uploaded && <button type="button" className="mixer-remove" onClick={() => {
                setTracks(existing => existing.filter(item => item.id !== track.id))
                URL.revokeObjectURL(track.image)
                uploads.current.delete(track.image)
              }}>Remove photo</button>}
            </div>
          </article>
        ))}
      </div>
      <div className="mixer-upload">
        <label>Instrument <select value={instrument} disabled={adding}
          onChange={event => setInstrument(event.currentTarget.value as Instrument)}>
          {instruments.map(name => <option key={name}>{name}</option>)}
        </select></label>
        <label>Add a photo <input type="file" accept="image/*" disabled={adding || tracks.length >= 9}
          onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void addPhoto(file)
          }} /></label>
      </div>
      <p className="mixer-status" role="status">{adding ? 'Turning your photo into a phrase…' : tracks.length >= 9
        ? 'The mix is full. Remove an added photo to make room.' : message}</p>
    </section>
  )
}
