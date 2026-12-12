import { useEffect, useRef, useState } from 'react'
import { Landscape } from './JourneyArt'
import { JourneyCast } from './JourneyCast'
import { playStep } from './photoMusic'
import './journey.css'

import { scenes } from './story'

const verses = [
  ['I was small. You held my hands.', 'The road felt short beside you.'],
  ['School bells rang. We took our time.', 'My brothers knew the long way home.'],
  ['I took your hand and said I would.', 'We made a home one day at a time.'],
  ['Now a little hand is holding mine.', 'And everyone I love is walking home.'],
]

const harmony = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
const melody = [64, 67, 69, 67, 64, 60, 62, 64, 65, 69, 72, 69, 67, 62, 59, 60]
const beat = 60 / 80

export function Journey() {
  const [scene, setScene] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [direction, setDirection] = useState(1)
  const [returning, setReturning] = useState(false)
  const [sound, setSound] = useState(false)
  const [lyric, setLyric] = useState(0)
  const [audioError, setAudioError] = useState(false)
  const transition = useRef(0)
  const stopAudio = useRef<(() => void) | null>(null)
  const moving = useRef(false)
  const stage = useRef<HTMLDivElement>(null)
  const playerX = useRef(42)
  const destination = useRef<number | null>(null)
  const keys = useRef(new Set<string>())
  const joystick = useRef(0)
  const joystickPointer = useRef<number | null>(null)

  function placePlayer(x: number) {
    playerX.current = x
    const element = stage.current
    element?.style.setProperty('--player-x', `${x}%`)
    element?.style.setProperty('--camera', String((x - 50) / 50))
  }

  useEffect(() => {
    const update = () => {
      const distance = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      stage.current?.style.setProperty('--depth', String(Math.min(1, Math.max(0, window.scrollY / distance))))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  function travel(delta: number) {
    if (moving.current) return
    moving.current = true
    destination.current = null
    const restart = delta > 0 && scene === scenes.length - 1
    const entry = delta > 0 ? 9 : 91
    stage.current?.style.setProperty('--cross-distance', `${playerX.current - entry}vw`)
    placePlayer(entry)
    setReturning(restart)
    setDirection(delta)
    setPrevious(scene)
    setScene((scene + delta + scenes.length) % scenes.length)
    transition.current = window.setTimeout(() => {
      if (restart) {
        window.scrollTo({ top: 0, behavior: 'instant' })
        stage.current?.style.setProperty('--depth', '0')
      }
      setPrevious(null)
      setReturning(false)
      moving.current = false
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 1250)
  }

  useEffect(() => {
    const movementKeys = ['ArrowLeft', 'ArrowRight', 'a', 'd']
    function keydown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (!movementKeys.includes(key)) return
      event.preventDefault()
      destination.current = null
      keys.current.add(key)
    }
    const keyup = (event: KeyboardEvent) => keys.current.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
    const clearMovement = () => {
      keys.current.clear()
      destination.current = null
      joystick.current = 0
      joystickPointer.current = null
      stage.current?.style.removeProperty('--stick-x')
    }
    let frame = 0
    let last = 0
    function walk(time: number) {
      const seconds = last ? Math.min(.05, (time - last) / 1000) : 0
      last = time
      const element = stage.current
      if (element && !moving.current) {
        const held = keys.current
        const x = playerX.current
        const target = destination.current
        const right = held.has('ArrowRight') || held.has('d')
        const left = held.has('ArrowLeft') || held.has('a')
        const horizontal = joystick.current || Number(right) - Number(left)
        const dx = target !== null ? target - x : horizontal * 100
        const stride = 33 * seconds * (target !== null ? 1 : Math.abs(horizontal))
        const nextX = x + Math.sign(dx) * Math.min(Math.abs(dx), stride)
        const walking = nextX !== x
        element.dataset.walking = String(walking)
        if (dx) element.dataset.facing = dx < 0 ? '-1' : '1'
        if (walking) placePlayer(Math.min(99, Math.max(1, nextX)))
        if (nextX >= 98 || nextX <= 2) travel(nextX >= 98 ? 1 : -1)
        else if (target !== null && Math.abs(nextX - target) < .01) destination.current = null
      }
      frame = window.requestAnimationFrame(walk)
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clearMovement)
    frame = window.requestAnimationFrame(walk)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clearMovement)
      window.cancelAnimationFrame(frame)
    }
  }, [scene])

  useEffect(() => () => {
    window.clearTimeout(transition.current)
    stopAudio.current?.()
  }, [])

  async function toggleSound() {
    if (stopAudio.current) {
      stopAudio.current()
      setSound(false)
      return
    }
    setAudioError(false)
    try {
      const context = new AudioContext()
      let timer = 0
      let frame = 0
      let active = true
      stopAudio.current = () => {
        active = false
        window.clearInterval(timer)
        window.cancelAnimationFrame(frame)
        stopAudio.current = null
        void context.close().catch(() => {})
      }
      await context.resume()
      if (!active) return
      const master = context.createGain()
      master.gain.value = .7
      master.connect(context.destination)
      const start = context.currentTime + .1
      let tick = 0
      let visibleLine = 0
      function schedule() {
        if (start + tick * beat < context.currentTime)
          tick = Math.ceil((context.currentTime - start) / beat)
        while (start + tick * beat < context.currentTime + .15) {
          const time = start + tick * beat
          const chord = harmony[Math.floor(tick / 4) % harmony.length]
          if (tick % 4 === 0) playStep(context, master, 'Piano', chord.map(pitch => ({pitch, strength: .62, brightness: .36})), time, .095)
          playStep(context, master, 'Guitar', [{pitch: melody[tick % melody.length], strength: .7, brightness: .48}], time, .13)
          if (tick % 2 === 1) playStep(context, master, 'Guitar', [{pitch: chord[2]+12, strength: .42, brightness: .27}], time + beat / 2, .065)
          tick++
        }
      }
      function syncLyrics() {
        const line = Math.max(0, Math.floor((context.currentTime - start) / (beat * 8))) % 8
        if (line !== visibleLine) {
          visibleLine = line
          setLyric(line)
        }
        frame = window.requestAnimationFrame(syncLyrics)
      }
      setLyric(0)
      setSound(true)
      schedule()
      timer = window.setInterval(schedule, 40)
      frame = window.requestAnimationFrame(syncLyrics)
    } catch {
      stopAudio.current?.()
      setSound(false)
      setAudioError(true)
    }
  }

  return (
    <main className="journey">
      <div ref={stage} className="journey-stage" data-direction={direction} data-moving={previous !== null} data-returning={returning}>
        {previous !== null && <div className="journey-shot j-exit"><Landscape scene={previous} layer="out"/></div>}
        <div className={`journey-shot ${previous !== null ? 'j-enter' : ''}`} key={scene}><Landscape scene={scene} layer="current"/></div>
        <div className="journey-vignette"/>
        <div className="journey-walk-area" aria-hidden="true" onClick={event => {
          if (event.button !== 0 || moving.current) return
          const bounds = stage.current?.getBoundingClientRect()
          if (!bounds) return
          keys.current.clear()
          const x = (event.clientX - bounds.left) / bounds.width * 100
          destination.current = x < 8 ? 1 : x > 92 ? 99 : x
        }}/>
        {previous !== null && <div className="journey-veil"/>}
        <div className="journey-girl journey-family"><JourneyCast scene={scene}/></div>
        <header className="journey-top">
          <a href="#">← Birthday gift</a>
          <button type="button" onClick={toggleSound}>{sound ? 'Mute soundtrack' : 'Play soundtrack'}</button>
        </header>
        <div className="journey-copy">
          <p>The story of  Mummmy</p>
          <h1 aria-live="polite">{scenes[scene].name}</h1>
          <p>{scenes[scene].caption}</p>
        </div>
        <div className="journey-bottom">
          {audioError && <p role="status">The soundtrack could not start. Try tapping Play soundtrack again.</p>}
          <p className="journey-lyric" key={sound ? lyric : `scene-${scene}`}>{sound ? verses.flat()[lyric] : verses[scene][0]}</p>
          <p className="journey-move-hint">Tap to either side of the family or use A / D or ← / →. Reach an edge to travel.</p>
          <nav aria-label="Journey scenes">
            <button type="button" onClick={() => travel(-1)} aria-label="Previous scene">← <span>Back</span></button>
            <span className="journey-count">{scene+1} / {scenes.length}</span>
            <button type="button" onClick={() => travel(1)} aria-label="Next scene"><span>Next</span> →</button>
          </nav>
        </div>
        <div className="journey-joystick" aria-hidden="true"
          onPointerDown={event => {
            if (joystickPointer.current !== null || event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            joystickPointer.current = event.pointerId
            destination.current = null
            moveJoystick(event.currentTarget, event.clientX)
          }}
          onPointerMove={event => {
            if (joystickPointer.current === event.pointerId)
              moveJoystick(event.currentTarget, event.clientX)
          }}
          onLostPointerCapture={event => {
            if (joystickPointer.current !== event.pointerId) return
            joystickPointer.current = null
            joystick.current = 0
            stage.current?.style.removeProperty('--stick-x')
          }}
        ><span className="journey-stick"/><span className="journey-stick-arrows">‹ <span>›</span></span></div>
      </div>
    </main>
  )

  function moveJoystick(element: HTMLElement, clientX: number) {
    const { left, width } = element.getBoundingClientRect()
    const radius = width * .29
    const x = (clientX - left - width / 2) / radius
    const bounded = Math.max(-1, Math.min(1, x))
    stage.current?.style.setProperty('--stick-x', `${bounded * radius}px`)
    joystick.current = Math.sign(bounded) * Math.max(0, (Math.abs(bounded) - .14) / .86)
  }
}
