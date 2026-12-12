import { useId } from 'react'

import { chapters, chapterLabels } from './story'

export function JourneyCast({ scene }: { scene: number }) {
  const id = useId()
  return <svg viewBox="-123 0 246 115" role="img" aria-label={chapterLabels[scene]}>
    <defs>
      <linearGradient id={id} x1="0%" y1="100%" x2="85%" y2="10%">
        <stop stopColor="#211b36" stopOpacity=".6"/>
        <stop offset=".5" stopColor="#211b36" stopOpacity="0"/>
        <stop offset="1" stopColor="#fff1bf" stopOpacity=".48"/>
      </linearGradient>
    </defs>
    {chapters[scene].map(({ x, size, outfit, colour, skirt }, index) => {
      const longCoat = skirt || outfit === 'dress'
      const coat = longCoat ? 'M-9 38Q0 31 9 38L18 83Q0 92 -18 83Z' : 'M-9 38Q0 31 9 38L14 72Q1 79 -14 72Z'
      return <g key={x} transform={`translate(${x} ${108 - 100*size}) scale(${size})`}>
        <ellipse cy="98" rx="17" ry="3" fill="#172031" opacity=".42"/>
        <g className="j-girl-body" style={{ animationDelay: `-${index*.24}s` }}>
          <path className="j-leg j-leg-back" d="M-7 69H1L-1 87 -5 97H-15L-10 92Z" fill="#29253a"/>
          <path className="j-leg j-leg-front" d="M2 69H10L12 91 17 96 15 98H7L3 91Z" fill="#40334a"/>
          {outfit === 'school' && <rect x="-19" y="42" width="15" height="25" rx="5" fill={colour} stroke="#312637"/>}
          {outfit === 'bride' && <path d="M-11 19Q-19 45 -25 78L-8 89 7 34Z" fill="#f6b57e" opacity=".77" stroke="#ffe0a4"/>}
          <path d={coat} fill={outfit === 'school' ? '#e5dfcc' : colour}/>
          <path d={coat} fill={`url(#${id})`}/>
          {outfit === 'school' && <path d="M-12 63H12L17 82H-17Z" fill={colour}/>}
          <path d="M-4 36 1 47 6 36" fill="none" stroke={outfit === 'bride' ? '#ffd184' : '#fff3d6'} strokeWidth="1.8"/>
          <path d="M-8 43Q-10 57 -2 65" fill="none" stroke={outfit === 'school' ? '#ada696' : '#433047'} strokeOpacity=".64" strokeWidth="4" strokeLinecap="round"/>
          <path d="M-3 31V38L5 37V28M-10 20Q-8 7 4 10Q12 11 12 22L15 26 11 28Q9 35 1 34Q-7 33 -10 20Z" fill="#e5aa83"/>
          <path d="M-11 26Q-16 13 -7 8Q3 3 11 11L12 18Q6 20 2 13Q-2 22 -7 22L-7 30Z" fill="#302637"/>
          {(skirt || outfit === 'dress') && <path d="M-9 16Q-15 24 -13 33L-8 38 -5 26Z" fill="#38293a"/>}
          <circle cx="8" cy="23" r="1" fill="#2d2536"/>
          {outfit === 'bride' && <g fill="#ffe0a3">
            <path d="M-12 77Q1 82 13 77L17 83Q0 90 -17 83Z"/>
            <circle cx="-5" cy="12" r="2.4"/><circle cx="-8" cy="15" r="2"/><circle cx="7" cy="31" r="1.8"/>
          </g>}
          {outfit === 'groom' && <path d="m6 46 3 -4 3 3 -3 4Z" fill="#f3ba90"/>}
        </g>
      </g>
    })}
  </svg>
}
