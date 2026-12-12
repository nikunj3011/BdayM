import { useEffect, useRef, useState } from 'react'
import { islandMusic } from './isleMusic'
import { createIsle } from './isleScene'
import { chapterLabels, scenes } from './story'
import { landmarks, seasons } from './garden'
import { playStep } from './photoMusic'
import { BirthdaySky } from './BirthdaySky'
import { climates } from './isleMagic'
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
  const [sailing, setSailing] = useState(false)
  const [more, setMore] = useState(false)
  const [music, setMusic] = useState(true)
  const track = useRef<ReturnType<typeof islandMusic> | null>(null)
  const [blooming, setBlooming] = useState(false)
  const [petal, setPetal] = useState(true)
  const [selected, setSelected] = useState(-1)

  const [stage,setStage]=useState(-1)
  const [weather,setWeather]=useState(0)
  const [photos,setPhotos]=useState<string[]>([])
  const memories=useRef<string[]>([])
  const menu=useRef<HTMLDetailsElement>(null)
  const tune=useRef(0)
  const bubbles=photos.length?photos:memories.current.filter(Boolean)
  useEffect(()=>()=>photos.forEach(url=>URL.revokeObjectURL(url)),[photos])

  async function ring(chimes=false) {
    try {
      const context = sound.current ??= new AudioContext()
      await context.resume()
      const notes = chimes ? [86,93,90,98,95] : [79,74,67]
      notes.forEach((pitch,i)=>playStep(context,chimes? context.destination : track.current?.bell ?? context.destination,'Piano',
        [{pitch,strength:.55,brightness:.7}],context.currentTime+i*(chimes ? .125 : .19),chimes ? .048 : .14))
    } catch {
      setMessage('The bell sways in the temple.')
    }
  }

  function visit(id: number,destination?:number) {
    world.current?.visit(id,destination)
    setSelected(id)
    setMessage(landmarks[id].message)
    if(id===0) void ring()
    if(id===14) {
      const count=world.current?.flowers??0
      setMessage(count===5?'Five flowers for you, Mummy!':count+' of 5 flowers collected')
    }
    if((id===3||id===14) && sound.current){
      const ctx=sound.current
      playStep(ctx,ctx.destination,'Piano',[{pitch:[72,76,79,81,84][tune.current++%5],strength:.7,brightness:.6}],ctx.currentTime,.15)
    }
    if(id===1 && currentChapter.current===0) void ring(true)
    if(id===3) setBlooming(value=>!value)
    setSailing(world.current?.sailing ?? false)
    setMore(false)
    if(id===7) setPetal(value=>!value)
  }

  useEffect(()=>{
    const view = canvas.current!
    if (!view.getContext('webgl2',{antialias:true})) {
      setFallback(true)
      return
    }
    const garden = createIsle(view,visit,showChapter,{
      audio:()=>track.current,stage:setStage,notice:setMessage,
      photo:(index,url)=>{memories.current[index]=url}
    })
    world.current = garden
    function startMusic(){
      try {
        const context = sound.current ??= new AudioContext()
        track.current ??= islandMusic(context)
        if(context.state!=='running') void context.resume().catch(()=>{})
      } catch { setMusic(false) }
    }
    startMusic()
    window.addEventListener('pointerdown',startMusic)
    window.addEventListener('touchend',startMusic)
    window.addEventListener('keydown',startMusic)
    function handleKey(event:KeyboardEvent) {
      if(event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement)return
      if(event.key==='Escape' && !garden.controlsEnabled){garden.finale(false);return}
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
      window.removeEventListener('pointerdown',startMusic)
      window.removeEventListener('touchend',startMusic)
      window.removeEventListener('keydown',startMusic)
      track.current?.dispose()
      garden.dispose()
      world.current = null
      void sound.current?.close()
    }
  },[])

  function showChapter(index:number) {
    currentChapter.current = index
    setChapter(index)
    setSailing(false)
    setMore(false)
    setSelected(-1)
    setMessage('')
  }

  function changeChapter(next:number) {
    const index = (next+seasons.length)%seasons.length
    world.current?.season(index)
    showChapter(index)
  }

  if(fallback) return <main className="isle-warning">This garden needs WebGL 2. Please open in a browser with hardware acceleration enabled.</main>
  let status = message
  if(selected===3 && !blooming) status = 'The lotus flowers fold back into buds.'
  if(selected===11 && !sailing) status = 'Back to shore.'
  if(selected===7 && !petal) status = 'The petal dips beneath the lake.'
  if(selected===6) status = 'Tap a plank to walk there, or choose a garden landmark to return.'
  if(selected===1 && chapter===0) status = 'The wind chimes sway among the blossoms.'
  return <main className="isle" data-night={night} data-season={seasons[chapter].name}>
    <canvas ref={canvas} aria-label={''+chapterLabels[chapter]+'. Drag to orbit, pinch or scroll to zoom.'}/>
    {stage<0 ? <>
    <header>
      <button aria-pressed={music} onClick={()=>{
        track.current?.enable(!music)
        setMusic(!music)
      }}>{music ? 'Music on' : 'Music off'}</button>
      <details ref={menu} className="isle-settings">
        <summary>Options</summary>
        <div>
          <label>Weather <select value={weather} onChange={e=>{
            const index=Number(e.target.value)
            setWeather(index)
            world.current?.weather(index)
            if(index===3){world.current?.light(false);setNight(false)}
          }}>{climates.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
          <label>Family photos · {photos.length} selected
            <input type="file" multiple accept="image/*" onChange={e=>{
              setPhotos(Array.from(e.target.files??[]).slice(0,8).map(file=>URL.createObjectURL(file)))
            }}/>
          </label>
          <small>Up to 8 photos stay in this tab. Refresh to clear them.</small>
          <button onClick={()=>world.current?.finale(true)}>Play birthday finale</button>
        </div>
      </details>
      <button onClick={()=>world.current?.reset()}>Reset view</button>
      <button onClick={()=>{world.current?.light(!night);setNight(!night)}}>{night ? '☀ Day' : '☾ Night'}</button>
    </header>
    {night && <BirthdaySky/>}
    <section className="isle-chapter" key={chapter} aria-live="polite">
      <p> {seasons[chapter].name}</p>
      <h1>{scenes[chapter].name}</h1>
      <p>{scenes[chapter].caption}</p>
    </section>
    <footer>
      <p role="status">{status || 'Drag to orbit · Pinch or scroll to zoom · Walk to either end to change seasons'}</p>
      <nav className="isle-actions" data-more={more} aria-label="Garden activities">
        {landmarks.map(({name,action},i)=><button key={name} data-selected={i===selected}
          aria-pressed={i===7 ? petal : i===11 ? sailing : undefined}
          title={i===3 && blooming ? 'Close the flowers' : i===11 && sailing ? 'Return to shore' : i===7 && !petal ? 'Unfold the giant petal' : action}
          onClick={()=>visit(i)}>{i===1 ? ['Blossoms','Ginkgo','Snow tree','Willow'][chapter] : i===11 && sailing ? 'Return' : name}</button>)}
        <button className="isle-more" aria-expanded={more} onClick={()=>setMore(v=>!v)}>{more ? 'Less' : 'More'}</button>
      </nav>
      <nav className="isle-seasons" aria-label="Story seasons">
        <button onClick={()=>changeChapter(chapter-1)} aria-label="Previous season">‹</button>
        {seasons.map(({name},i)=><button key={name} aria-pressed={chapter===i} onClick={()=>changeChapter(i)}>{name}</button>)}
        <button onClick={()=>changeChapter(chapter+1)} aria-label="Next season">›</button>
      </nav>
    </footer>
    <div className="isle-pad">
      <button onClick={()=>world.current?.walk(-1)} aria-label={sailing ? "Sail left" : "Walk left"}>←</button>
      <button onClick={()=>world.current?.walk(1)} aria-label={sailing ? "Sail right" : "Walk right"}>→</button>
    </div>
    </> : <section className="isle-finale">
      {stage>=6 && <BirthdaySky/>}
      {stage>=16 && <div className="memory-bubbles">{bubbles.map((url,i)=>
        <img alt={'Family memory '+(i+1)} src={url} key={url} style={{animationDelay:i*.64+'s',left:(5+80*((i*3)%8)/8)+'%',top:(i%2?59:22)+'%'}}/>
      )}</div>}
      {stage>=28 && <div className="isle-letter">
        From the little girl you once were,<br/>to the incredible mother you became,<br/>
        every chapter of your life made mine possible.
        <strong>Happy Birthday, Mummy ❤️</strong>
        With love, Nikunj.
      </div>}
      <button onClick={()=>world.current?.finale(false)}>Back to island</button>
    </section>}
  </main>
}
