import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Girl } from './JourneyArt'
import { playStep } from './photoMusic'
import './island.css'

const places = [
  { name: 'Pavilion', icon: '♬', x: 573, y: 175, walk: 579, action: 'Ring the bell', note: 'A bell rings out over the lake.' },
  { name: 'Willow', icon: '❧', x: 326, y: 173, walk: 387, action: 'Shake loose some leaves', note: 'A light breeze carries leaves over the water.' },
  { name: 'Koi pond', icon: '≈', x: 177, y: 456, walk: 313, action: 'Feed the koi', note: 'The koi swim over to the feeding spot.' },
  { name: 'Lotus bed', icon: '✿', x: 450, y: 491, walk: 462, action: 'Open the lotus flowers', note: 'The lotus flowers open, one by one.' },
  { name: 'Stone lantern', icon: '◈', x: 698, y: 301, walk: 685, action: 'Light the lantern', note: 'A soft flame lights the bend in the path.' },
  { name: 'Reed bank', icon: '↗', x: 810, y: 361, walk: 765, action: 'Call the birds', note: 'Birds lift out of the reeds and cross the lake.' },
] as const

const points = Array.from({ length: 180 }, (_, i) => {
  const get = (offset: number) => {
    const value = Math.sin(i * 32.71 + offset) * 14321.194
    return value - Math.floor(value)
  }
  return [get(2), get(3), get(12)]
})

export function Island() {
  const [selected, setSelected] = useState(0)
  const [position, setPosition] = useState(390)
  const [facing, setFacing] = useState(1)
  const [night, setNight] = useState(false)
  const [lit, setLit] = useState(false)
  const [bloom, setBloom] = useState(false)
  const [effect, setEffect] = useState({ place: -1, count: 0 })
  const [message, setMessage] = useState('')
  const scene = useRef<SVGSVGElement>(null)
  const sound = useRef<AudioContext | null>(null)
  const place = places[selected]

  useEffect(() => () => { void sound.current?.close() }, [])

  function walk(x: number) {
    setFacing(x < position ? -1 : 1)
    setPosition(Math.max(265, Math.min(780, x)))
  }

  function visit(index: number) {
    setSelected(index)
    setMessage('')
    walk(places[index].walk)
  }

  function tapPath(event: MouseEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    if (point.y > 280 && point.y < 452 && point.x > 225 && point.x < 825) walk(point.x)
    else if (point.y >= 452) {
      const ripple = scene.current?.querySelector<SVGCircleElement>('.island-tap-ripple')
      ripple?.setAttribute('cx', String(point.x))
      ripple?.setAttribute('cy', String(point.y))
      ripple?.animate([{ opacity: .8, r: '3px' }, { opacity: 0, r: '34px' }], 850)
    }
  }

  async function ring() {
    try {
      const context = sound.current ??= new AudioContext()
      await context.resume()
      ;[79, 74, 67].forEach((pitch, index) => playStep(context, context.destination, 'Piano',
        [{ pitch, strength: .55, brightness: .7 }], context.currentTime + index * .19, .14))
    } catch {
      setMessage('The bell sways in the pavilion.')
    }
  }

  function interact() {
    setEffect(old => ({ place: selected, count: old.count + 1 }))
    setMessage(place.note)
    if (selected === 0) void ring()
    if (selected === 3) {
      setBloom(!bloom)
      if (bloom) setMessage('The lotus flowers fold back into buds.')
    }
    if (selected === 4) {
      setLit(!lit)
      if (lit) setMessage('The lantern goes out.')
    }
  }

  return <main className="island-page" data-night={night}>
    <header className="island-header">
      <nav aria-label="Birthday pages"><a href="#">Birthday gift</a><a href="#journey">Mum’s story</a></nav>
      <button onClick={() => setNight(!night)}>{night ? '☀ Switch to day' : '☾ Switch to night'}</button>
    </header>
    <div className="island-title"><p>A lakeside garden</p><h1>Willowlight Isle</h1></div>
    <div className="island-stage" tabIndex={0} aria-label="Island path. Use left and right arrow keys to walk."
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          walk(position + (event.key === 'ArrowLeft' ? -23 : 23))
        }
      }}>
      <svg ref={scene} className="island-art" viewBox="0 0 1000 580" onClick={tapPath} aria-label="Illustrated island with a pavilion, willow, and lake">
        <defs>
          <linearGradient id="isl-lake" x2="0%" y2="100%"><stop className="isl-sky"/><stop offset="1" className="isl-water"/></linearGradient>
          <radialGradient id="isl-halo"><stop stopColor="#fff6c6" stopOpacity=".5"/><stop offset="1" stopColor="#fff6c6" stopOpacity="0"/></radialGradient>
          <linearGradient id="isl-land" x2="26%" y2="100%"><stop stopColor="#9aab6b"/><stop offset=".47" stopColor="#4d704f"/><stop offset="1" stopColor="#234d49"/></linearGradient>
          <linearGradient id="isl-rock" x2="56%" y2="100%"><stop stopColor="#d2c6a3"/><stop offset=".46" stopColor="#808776"/><stop offset="1" stopColor="#354e4e"/></linearGradient>
          <linearGradient id="isl-roof" x2="15%" y2="100%"><stop stopColor="#697f7a"/><stop offset=".56" stopColor="#30494b"/><stop offset="1" stopColor="#142d38"/></linearGradient>
          <filter id="isl-soft"><feGaussianBlur stdDeviation="9"/></filter>
        </defs>
        <path d="M0 0H1000V580H0Z" fill="url(#isl-lake)"/>
        <ellipse cx="741" cy="159" rx="289" ry="167" fill="url(#isl-halo)"/>
        <path d="M0 239Q85 193 156 208T315 214Q420 185 500 244T678 223Q752 160 850 164T1000 204V265H0Z" className="island-hills"/>
        <g className="island-mist" fill="#c3e1d7" opacity=".21" filter="url(#isl-soft)"><ellipse cx="236" cy="215" rx="252" ry="23"/><ellipse cx="774" cy="268" rx="260" ry="21"/></g>
        {points.slice(0, 88).map(([x,y,w], i) => <path className="island-glint" key={i} d={`M${x*1000} ${225+y*352}h${7+w*44}`} stroke={i%3 ? '#c1e6dc' : '#fff5b5'} style={{ animationDelay: `-${i*.32}s` }}/>)}
        <ellipse cx="514" cy="441" rx="356" ry="61" fill="#122f3b" opacity=".43" filter="url(#isl-soft)"/>
        <path d="M164 416Q208 374 277 363Q317 305 392 301Q462 235 549 260Q638 240 673 303Q769 321 809 367Q896 397 822 436Q733 492 577 471Q500 502 393 475Q253 489 164 416Z" fill="url(#isl-land)" stroke="#a1b681" strokeWidth="2"/>
        <path d="M197 428Q285 458 377 441T551 446T810 419" stroke="#243e3e" strokeWidth="19" fill="none" opacity=".54"/>
        {points.slice(0, 55).map(([x,y,w], i) => <path key={i} transform={`translate(${210+x*600} ${389+y*52}) scale(${.32+w*.66})`} d="m-28 0 16-22 31 2 17 13-6 14-39 5Z" fill="url(#isl-rock)" opacity={.4+w*.6}/>)}
        <path d="M279 398Q428 421 506 383Q551 365 574 291Q604 345 648 370T783 385" fill="none" stroke="#e3cca0" strokeWidth="12" strokeLinecap="round" opacity=".67"/>
        <g transform="translate(574 285)">
          <path d="M-63 13 -51-10H50L64 13 47 32H-45Z" fill="url(#isl-rock)"/>
          <path d="M-47 9V-64M45 9V-64M-20 4V-55M20 4V-55" stroke="#763f3b" strokeWidth="9"/>
          <path d="M-47 0Q0 18 45 0" stroke="#c18161" strokeWidth="4" fill="none"/>
          <path d="M-80-57Q-39-39 0-110Q31-46 83-59Q71-39 47-38Q0-23-42-40Q-68-39-80-57Z" fill="url(#isl-roof)" stroke="#c1aa74" strokeWidth="1.8"/>
          {[-57,-43,-28,-14,0,14,28,43,57].map(x => <path key={x} d={`M0 -105Q${x*.42} -60 ${x} -42`} fill="none" stroke="#a3beb0" strokeOpacity=".44"/>)}
          <g className={effect.place === 0 ? 'island-bell' : ''} key={effect.place === 0 ? effect.count : 0}><path d="M0-42v10m-7 10 3-11h8l3 11Z" stroke="#f9d48a" fill="#a8763f"/></g>
        </g>
        <path d="M344 391Q359 332 354 279Q347 244 319 211M355 293Q380 260 427 226M350 277Q318 251 280 251" stroke="#493c38" strokeWidth="24" strokeLinecap="round" fill="none"/>
        <path d="M348 374Q366 309 349 270T320 213M361 290Q384 252 424 226" stroke="#a68559" strokeWidth="4" fill="none"/>
        <g key={effect.place === 1 ? effect.count : 0} className={effect.place === 1 ? 'island-canopy gust' : 'island-canopy'}>
          {points.slice(0, 78).map(([x,y,w], i) => <ellipse key={i} cx={250+x*183} cy={193+y*70-Math.sin(x*Math.PI)*36} rx={12+w*19} ry={5+w*9} fill={['#244b40','#3f7253','#699754','#a0b967','#d1ce83'][i%5]}/>)}
          {effect.place === 1 && points.slice(0, 24).map(([x,y,w],i) => <ellipse key={i} className="island-falling" cx={278+x*136} cy={197+y*58} rx={2+w*4} ry="2" fill="#f0d68d" style={{animationDelay:`${i*.04}s`}}/>)}
        </g>
        {points.slice(0, 32).map(([x,y,w], i) => <path key={i} className="island-reed" d={`M${766+x*68} ${388+y*34}q-4 -${10+w*14} 6 -${20+w*22}`} stroke={i%2 ? '#b6c984' : '#345e48'} strokeWidth="2" fill="none"/>)}
        <g transform="translate(696 352)"><path d="M-13 7H13L6 1V-28H-5V1Z" fill="url(#isl-rock)"/><rect x="-11" y="-45" width="22" height="20" rx="3" fill={lit ? '#ffd87c' : '#454e4a'}/><path d="m-17-43 17-14 17 14Z" fill="url(#isl-rock)"/>{lit && <circle cy="-34" r="45" fill="url(#isl-halo)" className="island-flame"/>}</g>
        {points.slice(0, 17).map(([x,y,w], i) => <g key={i} transform={`translate(${323+x*265} ${457+y*62})`}><path d="M0 0 12-5a13 6 0 1 1-7-1Z" fill={i%2 ? '#7ba66c' : '#477f63'}/>{i%3 === 0 && <path className={bloom ? 'island-flower open' : 'island-flower'} d="M-10-5Q-12-11-5-9Q-9-15 0-18Q8-15 5-9Q12-11 10-5Q1 2-10-5Z" fill="#f4b5c3" stroke="#ffebdc"/>}</g>)}
        <g className={effect.place === 2 ? 'island-fish shoal' : 'island-fish'} key={effect.place === 2 ? effect.count : 0}>
          {[0,1,2].map(i => <g key={i} transform={`translate(${213+i*36} ${465+i*12})`}><path d="M-15 0q14-12 28 0Q0 10-15 0l-9-6v12Z" fill={i%2 ? '#f3c985' : '#df896a'}/><path d="M-6-4q8-4 13-1l-3 8-6 1Z" fill="#fff0d1"/></g>)}
        </g>
        {effect.place === 5 && <g className="island-flock" key={effect.count} fill="#fff4d1">{[0,1,2,3].map(i => <path key={i} transform={`translate(${744+i*20} ${339+i*8})`} d="M-11 1q7-9 11-1Q5-8 13-4 6-2 0 4Z"/>)}</g>}
        <circle className="island-tap-ripple" r="3" fill="none" stroke="#e0f5e5" opacity="0"/>
        <g className="island-walker" style={{transform: `translate(${position}px, ${position > 510 && position < 630 ? 341 : 400}px)`}}><g transform={`scale(${facing} 1) translate(-26 -72)`}><svg width="54" height="74"><Girl/></svg></g></g>
        {places.map((spot, i) => <g key={spot.name} transform={`translate(${spot.x} ${spot.y})`}>
          <g className="island-marker" data-active={selected === i} onClick={event => { event.stopPropagation(); visit(i) }}>
            <circle r="20"/><text textAnchor="middle" y="6">{spot.icon}</text>
          </g>
        </g>)}
      </svg>
    </div>
    <section className="island-controls" aria-label="Explore the island">
      <div className="island-stops">{places.map((stop, index) => <button key={stop.name} aria-pressed={selected === index} onClick={() => visit(index)}>{stop.name}</button>)}</div>
      <div className="island-response"><button onClick={() => walk(position-65)} aria-label="Walk left">←</button><button className="island-action" onClick={interact}>{selected === 3 && bloom ? 'Close the lotus flowers' : selected === 4 && lit ? 'Put out the lantern' : place.action}</button><button onClick={() => walk(position+65)} aria-label="Walk right">→</button></div>
      <p role="status">{message || 'Tap a landmark to visit it, or tap the lake to make a ripple.'}</p>
    </section>
  </main>
}
