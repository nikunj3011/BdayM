const palettes = [
  ['#513043','#f7aa71','#fff1bc','#9b443c','#632d39','#f18a45','#fbc375','#502639','#d87964'],
  ['#476b90','#b5dacb','#fff9ce','#4d7777','#274e62','#74a78c','#fff3da','#254b60','#80bbad'],
  ['#122740','#4ac8d6','#bfffee','#217486','#172e49','#42afb8','#9ffbe7','#0e2e4b','#319fa8'],
  ['#264737','#9db851','#fff4ae','#56814d','#274a3d','#8dad47','#e7ef8d','#22564b','#99be59'],
]

const random = (index: number) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}
const range = (count: number) => Array.from({ length: count }, (_, i) => i)

export function Landscape({ scene, layer }: { scene: number; layer: string }) {
  const [shade, sky, sun, far, bark, leaf, spark, deep, water] = palettes[scene]
  const id = `land-${scene}-${layer}`
  const ref = (name: string) => `url(#${id}-${name})`
  const meadow = scene === 1
  const sunX = [820, 615, 710, 480][scene]
  const sunY = [220, 145, 181, 167][scene]
  return (
    <svg className="journey-landscape" viewBox="0 0 1200 660" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id+'-sky'} x2="0" y2="1">
          <stop stopColor={shade}/><stop offset=".7" stopColor={sky}/><stop offset="1" stopColor={sun}/>
        </linearGradient>
        <radialGradient id={id+'-sun'}>
          <stop stopColor={sun}/><stop offset=".24" stopColor={sun} stopOpacity=".85"/><stop offset="1" stopColor={sun} stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id+'-water'} x2="0" y2="1">
          <stop stopColor={water}/><stop offset="1" stopColor={deep}/>
        </linearGradient>
        {['left', 'right'].map(side => <linearGradient key={side} id={id+'-bark-'+side}
          x1={side === 'left' ? '100%' : '0%'} x2={side === 'left' ? '0%' : '100%'}>
          <stop stopColor={shade}/><stop offset=".24" stopColor={bark}/>
          <stop offset=".71" stopColor={far}/><stop offset=".94" stopColor={sky}/>
          <stop offset="1" stopColor={sun}/>
        </linearGradient>)}
        <linearGradient id={id+'-canopy'} x2="0%" y2="100%">
          <stop stopColor={spark}/><stop offset=".46" stopColor={leaf}/><stop offset="1" stopColor={bark}/>
        </linearGradient>
        <linearGradient id={id+'-bank'} x2="0%" y2="100%">
          <stop stopColor={leaf}/><stop offset=".38" stopColor={far}/><stop offset="1" stopColor={deep}/>
        </linearGradient>
        <radialGradient id={id+'-bounce'}>
          <stop stopColor={sun} stopOpacity=".39"/><stop offset=".58" stopColor={sky} stopOpacity=".19"/>
          <stop offset="1" stopColor={sky} stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id+'-beam'} x2="0" y2="1">
          <stop stopColor={sun} stopOpacity=".6"/><stop offset="1" stopColor={sun} stopOpacity="0"/>
        </linearGradient>
        <filter id={id+'-blur'} x="-35%" width="170%" y="-100%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
        <clipPath id={id+'-reflection'}><path d="M0 465H1200V660H0Z"/></clipPath>
        <g id={id+'-trees'}>
          {range(meadow ? 13 : 35).map(i => {
            const near = meadow || i >= 23
            const x = meadow ? (i < 6 ? i * 26 - 25 : 1050 + (i-6)*27) : i % 12 * 109 + random(i+scene*9)*63 - 48
            const w = near ? 14 + random(i+7)*43 : 6 + random(i+5)*22
            const lean = (random(i+12)-.5)*116
            const y = near ? 465 : 421+random(i)*37
            const litSide = x < sunX ? 1 : -1
            return (
              <g key={i} transform={`translate(${x} ${y})`} opacity={near ? .93 : .23+random(i+3)*.35}>
                <path fill={near ? ref(litSide === 1 ? 'bark-right' : 'bark-left') : far} d={`M${-w} 0 Q${w*.1} -39 ${lean*.26} -145 Q${lean*.7} -305 ${lean-w*.42} -480 H${lean+w*.5} Q${lean*.9+w*.55} -290 ${lean*.4+w*.54} -155 Q${w*.65} -39 ${w*1.13} 0Z`}/>
                {near && <g fill="none" strokeLinecap="round">
                  {range(5).map(j => {
                    const t = j - 2
                    return <path key={j} d={`M${w*t*.15} -${14+j*12}Q${lean*.39+w*t*.16} -154 ${lean*.67+w*t*.14} -283T${lean+w*t*.15} -470`}
                      stroke={j%2 ? shade : sun} strokeWidth={j%2 ? 1.6 : .8} opacity={j%2 ? .45 : .32}/>
                  })}
                  <path d={`M${litSide*w*.42} -31Q${lean*.32+litSide*w*.32} -130 ${lean*.52+litSide*w*.32} -218`}
                    stroke={sun} strokeWidth="1.8" opacity=".46"/>
                </g>}
                <g className="j-bough" style={{ animationDelay: `-${random(i+4)*5}s` }}>
                  <path fill="none" stroke={bark} strokeWidth={w*.26} d={`M${lean*.5} -229 Q${lean-38} -308 ${lean-108} -337 M${lean*.7} -269 Q${lean+44} -340 ${lean+109} -362`}/>
                  {range(near ? 19 : 7).map(j => <ellipse key={j} cx={lean+(random(i*73+j)-.5)*230} cy={-343-random(i*13+j+15)*111} rx={13+random(i*17+j)*39} ry={7+random(i*19+j)*21} fill={near ? ref('canopy') : leaf} opacity={.37+random(j+i)*.59}/>)}
                </g>
              </g>
            )
          })}
        </g>
      </defs>
      <path fill={ref('sky')} d="M0 0H1200V473H0Z"/>
      <g className="j-far-depth">
      <ellipse cx={sunX} cy={sunY} rx="333" ry="262" fill={ref('sun')}/>
      <circle cx={sunX} cy={sunY} r={scene === 2 ? 26 : 33} fill={sun} opacity=".86"/>
      <path fill={far} opacity=".38" d="M0 240 115 137 183 194 266 94 345 142 420 244 520 195 603 258 765 109 821 172 879 122 964 230 1033 183 1200 216V467H0Z"/>
      <path fill={far} opacity=".67" d="M0 297 153 213 257 267 345 209 487 337 565 336 706 276 805 329 924 238 1017 282 1100 206 1200 274V465H0Z"/>
      <path fill={leaf} opacity=".45" d="M0 377Q148 295 357 384T702 394Q964 314 1200 353V466H0Z"/>
      </g>
      <g className="j-tree-depth"><use href={'#'+id+'-trees'}/></g>
      {scene === 2 && <g fill={spark} opacity=".68">
        {range(22).map(i => {
          const x = 14 + i * 57
          const length = 28 + random(i + 10) * 119
          return <g key={i} transform={`translate(${x} -5)`}><g className="j-vine" style={{ animationDelay: `-${random(i)*5}s` }}>
            <path d={`M0 0Q-12 ${length*.5} 1 ${length}`} fill="none" stroke={leaf}/>
            {range(7).map(j => <path key={j} transform={`translate(-4 ${(j+1)*length/8})`} d={j%2 ? 'M0 0q13 -8 15 0Q9 8 0 0' : 'M0 0q-13 -8 -15 0Q-9 8 0 0'}/>)}
          </g></g>
        })}
      </g>}
      <g className="j-sunbeams" fill={ref('beam')} filter={ref('blur')}>
        {range(5).map(i => {
          const x = sunX + (i-2)*49
          const spread = (i-2)*60
          return <path key={i} d={`M${x} ${sunY-85}h${12+i*2}L${x+spread+46} 505H${x+spread-27}Z`} opacity={scene === 2 ? .15 : .3+i*.035}/>
        })}
      </g>
      <g className="j-mist" fill={sun} opacity=".3" filter={ref('blur')}>
        <ellipse cx="351" cy="424" rx="415" ry="20"/><ellipse cx="931" cy="450" rx="355" ry="10"/>
      </g>
      <path fill={ref('water')} d="M0 459H1200V660H0Z"/>
      <g clipPath={ref('reflection')} opacity=".27">
        <g className="j-reflection"><use href={'#'+id+'-trees'} transform="translate(0 814) scale(1 -.75)"/></g>
        <ellipse cx={sunX} cy="478" rx="137" ry="126" fill={ref('sun')}/>
      </g>
      <path d="M0 467 Q155 441 314 456T595 455Q877 436 1200 458L1200 484Q946 475 751 486T296 480Q156 470 0 491Z" fill={ref('bank')}/>
      <ellipse cx={sunX} cy="468" rx="255" ry="29" fill={ref('bounce')}/>
      {range(17).map(i => {
        const x = i*76
        return <ellipse key={i} cx={x + (x-sunX)*.035} cy={470+random(i+44)*8} rx={13+random(i+6)*25} ry="2" fill={deep} opacity=".31"/>
      })}
      <path d="M0 469Q160 451 310 463T586 463Q884 445 1200 465" fill="none" stroke={sun} strokeOpacity=".51" strokeWidth="3"/>
      <g opacity=".65">
        {range(36).map(i => {
          const y = 490 + i * 4.7
          const width = 7 + i * 2.6
          return <path key={i} className="j-ripple" d={`M${sunX + (random(i+90)-.5)*width*3} ${y}h${width*random(i+41)}`} stroke={sun} strokeWidth={1+i*.065} strokeLinecap="round" style={{ animationDelay: `-${random(i+97)*5}s` }}/>
        })}
      </g>
      {(scene === 2 || scene === 3) && <g>
        {range(19).map(i => <g key={i} transform={`translate(${random(i+49)*1200} ${502+random(i+80)*150})`}>
          <g className="j-lily" style={{ animationDelay: `-${random(i+6)*6}s` }}>
            <path d="M0 0 12 -5A15 6 0 1 1 -6 -5Z" fill={leaf} stroke={far}/>
            <path d="M0 1 10 3M-1 0 -9 2" stroke={sky} opacity=".55"/>
            {i%3 === 0 && <path d="M-6 -2q-5 -4 -4 -8 5 1 8 5 0 -6 4 -9 3 4 1 9 4 -4 8 -3 -2 7 -9 8Z" fill={spark}/>}
          </g>
        </g>)}
      </g>}
      {range(50).map(i => <path key={i} className="j-ripple" d={`M${random(i+31)*1200} ${488+random(i+100)*178}q${15+random(i+12)*53} -4 ${31+random(i+9)*103} 0`} fill="none" stroke={i%4===0 ? spark : sky} strokeWidth={.7+random(i+9)*1.8} style={{ animationDelay: `-${random(i)*9}s` }}/>)}
      {range(5).map(i => <ellipse key={i} className="j-ring" cx={163+i*219} cy={523+random(i)*101} rx="65" ry="10" stroke={spark} fill="none" style={{ transformOrigin: `${163+i*219}px ${523+random(i)*101}px`, animationDelay: `-${i*1.1}s` }}/>)}
      <g className="j-flower-depth">{range(meadow ? 170 : 100).map(i => {
        const x = random(i+111)*1210
        const foreground = !meadow && i%4 === 0
        const y = foreground ? 659+random(i+12)*16 : 459+random(i+8)*15
        const h = (foreground ? 23 : 7)+random(i+6)*(meadow ? 55 : 38)
        const size = 2+random(i+55)*(foreground ? 6 : 4)
        return <g key={i} transform={`translate(${x} ${y})`}><g className="j-flower" style={{animationDelay:`-${random(i)*3}s`}}>
          <path d={`M0 1Q-3 ${-h*.56} 7 ${-h}M0 -5Q-8 -18 -11 -13`} fill="none" stroke={foreground ? far : leaf} strokeWidth={foreground ? 2.1 : 1.4}/>
          <g transform={`translate(7 ${-h})`} fill={i%3 ? spark : sun}>
            {range(5).map(petal => <ellipse key={petal} transform={`rotate(${petal*72})`} cy={-size*.63} rx={size*.43} ry={size*.78}/>)}
            <circle r={size*.38} fill={scene === 2 ? '#e9ffff' : '#e7a953'}/>
          </g>
        </g></g>
      })}</g>
      {range(7).map(i => <g key={i} transform={`translate(${290+i*58} ${167+random(i+6)*141})`}><g className="j-bird" style={{animationDelay:`-${i*2.15}s`}} fill={sun}><path d="M-4 0Q0 -2 7 0L3 2Q0 4 -4 2Z"/><path className="j-wing" d="M1 2Q-5 0 -13 1Q-9 -8 -3 -5L2 -1Q6 -7 14 -2Q7 -1 1 2Z"/></g></g>)}
      {range(62).map(i => <g key={i} transform={`translate(${random(i+500)*1200} ${random(i+800)*655})`}><ellipse className={scene === 0 ? 'j-petal' : 'j-dust'} rx={1+random(i+2)*3} ry={.8+random(i+9)*1.4} fill={i%3 ? spark : sun} style={{animationDelay:`-${random(i+2)*12}s`, animationDuration:`${5+random(i+1)*8}s`}}/></g>)}
    </svg>
  )
}

export function Girl() {
  return <svg viewBox="0 0 104 142" aria-hidden="true">
    <defs>
      <linearGradient id="journey-coat" x1="0%" y1="85%" x2="100%" y2="24%">
        <stop stopColor="#50273e"/><stop offset=".46" stopColor="#a84456"/><stop offset="1" stopColor="#e98a75"/>
      </linearGradient>
      <radialGradient id="journey-lantern">
        <stop stopColor="#fff3bc" stopOpacity=".9"/><stop offset="1" stopColor="#ffd083" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="47" cy="134" rx="32" ry="5" fill="#161827" opacity=".35"/>
    <g className="j-girl-body">
      <path className="j-leg j-leg-back" d="M44 101 39 119 30 130 25 129 25 134 34 135 49 121 54 102Z" fill="#292236"/>
      <path className="j-leg j-leg-front" d="M51 100 55 119 52 131 49 133 50 137 61 135 64 119 61 98Z" fill="#493444"/>
      <path className="j-scarf" d="M51 57Q26 57 8 48L3 56Q22 69 49 64Z" fill="#ffca76"/>
      <path d="M44 57Q53 53 63 60L69 88 77 109Q57 121 30 109L41 87Z" fill="url(#journey-coat)" stroke="#59253f" strokeWidth="2"/>
      <path d="M56 72 61 108M46 74 40 104" stroke="#ef9179" strokeWidth="2" opacity=".74"/>
      <path d="M34 107Q54 116 74 106" fill="none" stroke="#ffd297" strokeWidth="1.5" strokeDasharray="2 2"/>
      <path d="M52 60Q39 73 45 86L48 91Q52 92 54 87L50 82 57 66" fill="#cd5d65"/>
      <path d="m48 62 18 28" stroke="#5e3a32" strokeWidth="3"/><rect x="59" y="86" width="15" height="13" rx="3" fill="#d79658" stroke="#69432e" strokeWidth="2"/>
      <path d="M44 44Q37 20 57 19Q72 20 73 37L77 44 70 46Q69 54 62 55L62 62 49 61 51 48Z" fill="#f5bd98"/>
      <path d="M38 48Q31 30 40 21Q50 11 64 18Q72 22 73 33Q67 33 60 27Q56 41 48 41L49 54 38 60Z" fill="#2d223a"/>
      <path className="j-hair" d="M42 33Q34 37 33 49T19 63Q34 69 43 56L49 43Z" fill="#37263f"/>
      <path d="M39 32Q41 22 55 19" fill="none" stroke="#785061" strokeWidth="2"/>
      <path d="m65 36 3 1" stroke="#322238" strokeWidth="2" strokeLinecap="round"/>
      <path d="M49 56Q56 60 65 56L66 62Q58 68 47 63Z" fill="#ffd28c"/>
      <path d="M74 95v11" stroke="#8c6050" strokeWidth="2"/><path d="M68 107h12l-1 12H69Z" fill="#ffdd8a" stroke="#81543c" strokeWidth="2"/>
      <circle className="j-lantern" cx="74" cy="112" r="23" fill="url(#journey-lantern)"/>
    </g>
  </svg>
}
