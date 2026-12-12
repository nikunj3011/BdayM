const stars=[
  [[2,5],[6,1],[6,9],[6,17],[2,17],[10,17]],
  [[23,17],[23,9],[23,1],[14,12],[27,12]],
  [[38,1],[38,9],[38,17],[46,17],[51,12],[51,6],[46,1],[38,1]],
  [[70,1],[57,1],[57,9],[68,9],[57,9],[57,17],[70,17]],
  [[89,4],[86,1],[79,1],[76,5],[76,13],[79,17],[86,17],[89,14]],
]
export function BirthdaySky(){
  return <svg className="birthday-stars" viewBox="-3 -2 96 22" role="img" aria-label="14 December">
    {stars.map((points,i)=><g key={i}>
      <polyline points={points.join(' ')} stroke="#ffedbb" fill="none" strokeWidth=".28"/>
      {points.map(([x,y],j)=><circle key={j} cx={x} cy={y} fill="#fffade" r={j%2?.64:.89}/>)}
    </g>)}
  </svg>
}
