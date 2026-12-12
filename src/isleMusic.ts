import { instruments, photoPhrase, playStep, stepsPerLoop } from './photoMusic'

// Render once to an audio buffer. The loop stays in time even on slow WebGL frames.
async function score(season:number) {
  const beat=[.375,.31,.46,.35][season]
  const duration=beat*stepsPerLoop*4
  const rate=32000
  const audio=new OfflineAudioContext(1,rate*(duration+2),rate)
  const melody=[67,69,72,76,74,72,69,67,65,69,72,76,74,71,67,62]
  const bass=[48,45,41,43]
  const phrases=await Promise.all(instruments.map(name=>
    photoPhrase(import.meta.env.BASE_URL+'instruments/'+name.toLowerCase()+'.jpg',name).catch(()=>null)))
  for(let step=0;step<4*stepsPerLoop;step++){
    const local=step%stepsPerLoop, bar=Math.floor(step/stepsPerLoop)
    const at=step*beat
    const note=(pitch:number)=>[{pitch,brightness:.41,strength:.68}]
    if(step%8===0) playStep(audio,audio.destination,'Piano',note(bass[local>>3]),at,.077)
    if(step%2===0 && (step%8!==6 || bar%2)){
      const pitch=melody[(local/2+4*season)%16]-(bar===2 ? 12 : 0)
      playStep(audio,audio.destination,bar===1 ? 'Guitar':'Piano',note(pitch),at,.064)
    }
    instruments.forEach((name,i)=>{
      if(i===0 && season===0 || i===1 && season<2 || i===1 && bar<2) return
      const notes=phrases[i]?.[local]
      if(!notes || (name==='Sitar' && (bar===0 || step%2===0))) return
      playStep(audio,audio.destination,name,notes,at,[.036,.016,.04][i])
    })
  }
  const buffer=await audio.startRendering()
  const samples=buffer.getChannelData(0)
  // Wrap the last notes' decays across the seam.
  for(let i=0;i<rate*2;i++) samples[i]+=samples[Math.round(rate*duration)+i]
  return {buffer,duration}
}

export function islandMusic(context:AudioContext){
  const gain=context.createGain()
  gain.connect(context.destination)
  let disposed=false
  const source=context.createBufferSource()
  let current=-1, version=0, active=true, ending=false
  const cache=new Map<number,ReturnType<typeof score>>()
  const music=context.createGain()
  music.connect(gain)
  let loop=source
  function season(index:number){
    if(current===index)return
    current=index
    const request=++version
    if(!cache.has(index))cache.set(index,score(index))
    void cache.get(index)!.then(({buffer,duration})=>{
      if(disposed || request!==version)return
      if(loop.buffer)loop.stop()
      loop=context.createBufferSource()
      loop.connect(music)
      loop.buffer=buffer
      loop.loop=true
      loop.loopEnd=duration
      loop.start()
    })
  }
  const field=context.createBuffer(1,context.sampleRate*4,context.sampleRate)
  const data=field.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  const noise=context.createBufferSource()
  noise.buffer=field
  noise.loop=true
  const layers=[245,1350,5300].map((frequency,i)=>{
    const filter=context.createBiquadFilter(), volume=context.createGain()
    filter.type='bandpass'
    filter.frequency.value=frequency
    volume.gain.value=[.026,.008,.003][i]
    noise.connect(filter).connect(volume).connect(gain)
    return volume
  })
  const rumble=context.createBiquadFilter(), thunder=context.createGain()
  rumble.frequency.value=142
  thunder.gain.value=0
  noise.connect(rumble).connect(thunder).connect(gain)
  let nextThunder=0
  noise.start()
  const bird=window.setInterval(()=>{
    if(!active||ending||context.state!=='running')return
    for(let i=0;i<3;i++){
      const at=context.currentTime+i*.144
      const osc=context.createOscillator(),env=context.createGain()
      osc.frequency.setValueAtTime(1470+i*143,at)
      osc.frequency.exponentialRampToValueAtTime(2580-i*83,at+.09)
      env.gain.setValueAtTime(0,at)
      env.gain.linearRampToValueAtTime(.009,at+.02)
      env.gain.exponentialRampToValueAtTime(.0001,at+.116)
      osc.connect(env).connect(gain)
      osc.start(at);osc.stop(at+.12)
    }
  },8700)
  const bell=context.createPanner()
  bell.refDistance=1.3
  bell.rolloffFactor=.74
  bell.connect(context.destination)
  let tune=context.createGain()
  tune.connect(gain)
  return {
    bell,
    update(index:number,distance:number,pan:number,wind:number,rain:number,finale:number,lightning:number){
      season(index)
      const now=context.currentTime
      if(lightning>.2 && now>nextThunder && finale<0){
        nextThunder=now+4
        thunder.gain.setValueAtTime(0,now+.45)
        thunder.gain.linearRampToValueAtTime(.42,now+.63)
        thunder.gain.exponentialRampToValueAtTime(.0001,now+3)
      }
      bell.positionX.value=pan
      bell.positionZ.value=-distance
      layers[0].gain.setTargetAtTime(.021+.023*Math.abs(wind),now,.21)
      layers[1].gain.setTargetAtTime(.012+.02*rain,now,.32)
      layers[2].gain.setTargetAtTime(.003+.006*Math.abs(wind)+rain*.011,now,.29)
      if(ending!==(finale>=0)){
        ending=finale>=0
        music.gain.setTargetAtTime(ending?.026:1,now,.64)
        tune.disconnect()
        tune=context.createGain()
        tune.connect(gain)
        if(ending) {
          let at=now+4
          for(const [pitch,length] of [[60,1],[60,1],[62,2],[60,2],[65,2],[64,4],[60,1],[60,1],[62,2],[60,2],[67,2],[65,4],[60,1],[60,1],[72,2],[69,2],[65,2],[64,2],[62,3],[70,1],[70,1],[69,2],[65,2],[67,2],[65,5]]){
            playStep(context,tune,'Piano',[{pitch,strength:.84,brightness:.54}],at,.13)
            at+=length*.32
          }
        }
      }
    },
    enable(value:boolean){
      active=value
      gain.gain.setTargetAtTime(value ? 1 : 0,context.currentTime,.045)
    },
    dispose(){disposed=true;clearInterval(bird);noise.stop();if(loop.buffer)loop.stop();gain.disconnect();bell.disconnect()},
  }
}
