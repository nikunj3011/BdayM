import { useEffect, useRef, useState } from 'react'
import { islandMusic } from './isleMusic'
import { createIsle } from './isleScene'
import { chapterLabels } from './story'
import { landmarks, seasons } from './garden'
import { playStep } from './photoMusic'
import { BirthdaySky } from './BirthdaySky'
import './isle3d.css'

type Notice = { kind: 'cake' | 'well' | 'flowers'; text: string; count?: number }

function IslandNotice({notice}: {notice: Notice}) {
  const {kind, text, count} = notice
  return <div className="isle-notice" data-kind={kind} role="status" aria-atomic="true">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {kind==='cake' ? <path d="M3 20h18M4 20v-9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9M4 13q2 4 4 0 2 4 4 0 2 4 4 0 2 4 4 0M12 9V6M12 6q-3-1 0-5 3 4 0 5Z"/> :
       kind==='well' ? <path d="M12 21C-6 9 7 0 12 8c5-8 18 1 0 13ZM18 1v4m-2-2h4"/> :
       <><circle cx="12" cy="12" r="3"/>{[0,72,144,216,288].map(angle=><path key={angle} transform={`rotate(${angle} 12 12)`} d="M9 10C3 0 21 0 15 10"/>)}</>}
    </svg>
    <div>{text}
      {count!==undefined && <div className="isle-progress" aria-hidden="true">
        {[1,2,3,4,5].map(n=><span key={n} data-filled={n<=count}/>)}
      </div>}
    </div>
  </div>
}

export default function Isle3D() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<ReturnType<typeof createIsle> | null>(null)
  const sound = useRef<AudioContext | null>(null)
  const [chapter, setChapter] = useState(0)
  const currentChapter = useRef(0)
  const [night, setNight] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [notice,setNotice] = useState<Notice | null>(null)
  useEffect(()=>{
    if(!notice) return
    const timer=window.setTimeout(()=>setNotice(null), notice.kind==='well' ? 7500 : 5000)
    return ()=>window.clearTimeout(timer)
  },[notice])
  const [sailing, setSailing] = useState(false)
  const track = useRef<ReturnType<typeof islandMusic> | null>(null)
  const [stage,setStage]=useState(-1)
  const memories=useRef<string[]>([])
  const tune=useRef(0)
  const bubbles=memories.current.filter(Boolean)

  async function ring(chimes=false) {
    try {
      const context = sound.current ??= new AudioContext()
      await context.resume()
      const notes = chimes ? [86,93,90,98,95] : [79,74,67]
      notes.forEach((pitch,i)=>playStep(context,chimes? context.destination : track.current?.bell ?? context.destination,'Piano',
        [{pitch,strength:.55,brightness:.7}],context.currentTime+i*(chimes ? .125 : .19),chimes ? .048 : .14))
    } catch { /* The bell can still swing without audio. */ }
  }

  function visit(id: number,destination?:number) {
    world.current?.visit(id,destination)
    if(id===10 || id===13) {
      setNotice({kind:id===10 ? 'cake' : 'well',text:landmarks[id].message})
    } else if(id===14) {
      const count=world.current?.flowers??0
      setNotice({kind:'flowers',count,text:count===5 ? 'Five flowers for you, Mummy!' : count+' of 5 flowers collected'})
    } else {
      setNotice(null)
    }
    if(id===0) void ring()
    if((id===3||id===14) && sound.current){
      const ctx=sound.current
      playStep(ctx,ctx.destination,'Piano',[{pitch:[72,76,79,81,84][tune.current++%5],strength:.7,brightness:.6}],ctx.currentTime,.15)
    }
    if(id===1 && currentChapter.current===0) void ring(true)
    setSailing(world.current?.sailing ?? false)
  }

  useEffect(()=>{
    const view = canvas.current!
    const arrival = document.getElementById('arrival')
    if (!view.getContext('webgl2',{antialias:true})) {
      setFallback(true)
      arrival?.remove()
      return
    }
    const garden = createIsle(view,visit,showChapter,{
      audio:()=>track.current,stage:setStage,notice:text=>{
        setNotice(current=>current?.kind==='well' ? {...current,text} : current)
      },
      photo:(index,url)=>{memories.current[index]=url}
    })
    world.current = garden
    // createIsle draws its first frame synchronously. Let the browser present it before fading.
    if (arrival) {
      requestAnimationFrame(()=>{
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          arrival.remove()
          return
        }
        arrival.classList.add('ready')
        window.setTimeout(()=>arrival.remove(),600)
      })
    }
    function startMusic(){
      try {
        const context = sound.current ??= new AudioContext()
        track.current ??= islandMusic(context)
        if(context.state!=='running') void context.resume().catch(()=>{})
      } catch { /* Retry on the next user interaction. */ }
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
    setNotice(null)
  }

  function changeChapter(next:number) {
    const index = (next+seasons.length)%seasons.length
    world.current?.season(index)
    showChapter(index)
  }

  if(fallback) return <main className="isle-warning">This garden needs WebGL 2. Please open in a browser with hardware acceleration enabled.</main>
  return <main className="isle" data-night={night} data-season={seasons[chapter].name}>
    <canvas ref={canvas} aria-label={''+chapterLabels[chapter]+'. Drag to orbit, pinch or scroll to zoom.'}/>
    {stage<0 ? <>
    <header>
      <button className="isle-play-finale" onClick={()=>world.current?.finale(true)}>Finale</button>
      <button onClick={()=>world.current?.reset()}>Reset view</button>
      <button onClick={()=>{world.current?.light(!night);setNight(!night)}}>{night ? '☀ Day' : '☾ Night'}</button>
    </header>
    {night && <BirthdaySky/>}
    <footer>
      {notice && <IslandNotice key={notice.kind} notice={notice}/>}
      {sailing && <button className="isle-return" onClick={()=>visit(11)}>Return to shore</button>}
      <nav className="isle-seasons" aria-label="Story seasons">
        <button onClick={()=>changeChapter(chapter-1)} aria-label="Previous season">‹</button>
        {seasons.map(({name},i)=><button key={name} data-number={i+1} aria-label={name} aria-pressed={chapter===i} onClick={()=>changeChapter(i)}>{name}</button>)}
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
