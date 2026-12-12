import { useEffect, useRef, useState } from 'react'
import { Island as FlatIsland } from './Island'
import { createIsle } from './isleScene'
import { chapterLabels, scenes } from './story'
import { landmarks, seasons } from './garden'
import { playStep } from './photoMusic'
import './isle3d.css'

export default function Isle3D() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<ReturnType<typeof createIsle> | null>(null)
  const sound = useRef<AudioContext | null>(null)
  const [chapter, setChapter] = useState(0)
  const currentChapter = useRef(0)
  const [night, setNight] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [message, setMessage] = useState('')
  const [lit, setLit] = useState(false)
  const [blooming, setBlooming] = useState(false)
  const [petal, setPetal] = useState(false)
  const [selected, setSelected] = useState(-1)

  async function ring(chimes=false) {
    try {
      const context = sound.current ??= new AudioContext()
      await context.resume()
      const notes = chimes ? [86,93,90,98,95] : [79,74,67]
      notes.forEach((pitch,i)=>playStep(context,context.destination,'Piano',
        [{pitch,strength:.55,brightness:.7}],context.currentTime+i*(chimes ? .125 : .19),chimes ? .048 : .14))
    } catch {
      setMessage('The bell sways in the pavilion.')
    }
  }

  function visit(id: number,destination?:number) {
    world.current?.visit(id,destination)
    setSelected(id)
    setMessage(landmarks[id].message)
    if(id===0) void ring()
    if(id===1 && currentChapter.current===0) void ring(true)
    if(id===3) setBlooming(value=>!value)
    if(id===4) setLit(value=>!value)
    if(id===7) setPetal(value=>!value)
  }

  useEffect(()=>{
    const view = canvas.current!
    if (!view.getContext('webgl2',{antialias:true})) {
      setFallback(true)
      return
    }
    const garden = createIsle(view,visit,showChapter)
    world.current = garden
    function handleKey(event:KeyboardEvent) {
      if(event.ctrlKey || event.metaKey || event.altKey) return
      const key = event.key.toLowerCase()
      if(['a','d','arrowleft','arrowright'].includes(key)) {
        event.preventDefault()
        garden.walk(key==='a' || key==='arrowleft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown',handleKey)
    return ()=>{
      window.removeEventListener('keydown',handleKey)
      garden.dispose()
      world.current = null
      void sound.current?.close()
    }
  },[])

  function showChapter(index:number) {
    currentChapter.current = index
    setChapter(index)
    setSelected(-1)
    setMessage('')
  }

  function changeChapter(next:number) {
    const index = (next+seasons.length)%seasons.length
    world.current?.season(index)
    showChapter(index)
  }

  if(fallback) return <><div className="isle-warning">WebGL 2 is unavailable. You’re viewing the illustrated garden.</div><FlatIsland/></>
  let status = message
  if(selected===3 && !blooming) status = 'The lotus flowers fold back into buds.'
  if(selected===4 && !lit) status = 'The lantern goes out.'
  if(selected===7 && !petal) status = 'The petal dips beneath the lake.'
  if(selected===6) status = 'Tap a plank to walk there, or choose a garden landmark to return.'
  if(selected===1 && chapter===0) status = 'The wind chimes sway among the blossoms.'
  return <main className="isle" data-night={night} data-season={seasons[chapter].name}>
    <canvas ref={canvas} aria-label={'Willowlight Isle. '+chapterLabels[chapter]+'. Drag to orbit, pinch or scroll to zoom.'}/>
    <header>
      <a href="#">← Birthday gift</a>
      <a href="#journey">Mum’s story</a>
      <button onClick={()=>world.current?.reset()}>Reset view</button>
      <button onClick={()=>{world.current?.light(!night);setNight(!night)}}>{night ? '☀ Day' : '☾ Night'}</button>
    </header>
    <section className="isle-chapter" key={chapter} aria-live="polite">
      <p>Willowlight Isle · {seasons[chapter].name}</p>
      <h1>{scenes[chapter].name}</h1>
      <p>{scenes[chapter].caption}</p>
    </section>
    <footer>
      <p role="status">{status || 'Drag to orbit · Pinch or scroll to zoom · Walk to either end to change seasons'}</p>
      <nav className="isle-actions" aria-label="Garden activities">
        {landmarks.map(({name,action},i)=><button key={name} data-selected={i===selected}
          aria-pressed={i===7 ? petal : undefined}
          title={i===3 && blooming ? 'Close the flowers' : i===4 && lit ? 'Put out the lantern' : i===7 && !petal ? 'Unfold the giant petal' : action}
          onClick={()=>visit(i)}>{i===1 ? ['Blossoms','Ginkgo','Snow tree','Willow'][chapter] : name}</button>)}
      </nav>
      <nav className="isle-seasons" aria-label="Story seasons">
        <button onClick={()=>changeChapter(chapter-1)} aria-label="Previous season">‹</button>
        {seasons.map(({name},i)=><button key={name} aria-pressed={chapter===i} onClick={()=>changeChapter(i)}>{name}</button>)}
        <button onClick={()=>changeChapter(chapter+1)} aria-label="Next season">›</button>
      </nav>
    </footer>
    <div className="isle-pad">
      <button onClick={()=>world.current?.walk(-1)} aria-label="Walk left">←</button>
      <button onClick={()=>world.current?.walk(1)} aria-label="Walk right">→</button>
    </div>
  </main>
}
