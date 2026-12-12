import * as T from 'three'

export const climates=['Auto','Clear','Rain','Rainbow','Snow','Storm'] as const
const smooth=T.MathUtils.smoothstep
const tau=Math.PI*2

export function magic(){
  const root=new T.Group(), pose=new T.Object3D()
  function batch(geometry:T.BufferGeometry,color:string,count:number){
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color,fog:false}),count)
    mesh.frustumCulled=false
    mesh.raycast=()=>{}
    root.add(mesh)
    return mesh
  }
  function put(m:T.InstancedMesh,i:number,x:number,y:number,z:number,w:number,h=w,d=w,roll=0){
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(0,0,roll)
    pose.updateMatrix()
    m.setMatrixAt(i,pose.matrix)
  }
  const sphere=new T.IcosahedronGeometry(1)
  const bowls=batch(new T.CylinderGeometry(1,.6,1,9),'#b75021',240)
  const flames=batch(sphere,'#ffcd44',240)
  flames.material.color.multiplyScalar(4)
  const glow=batch(sphere,'#ffd552',240)
  Object.assign(glow.material,{blending:T.AdditiveBlending,opacity:.17,transparent:true,depthWrite:false})
  const bugs=batch(sphere,'#fff358',46)
  bugs.material.color.multiplyScalar(3)
  const rain=batch(sphere,'#e3faff',940)
  Object.assign(rain.material,{transparent:true,depthWrite:false})
  const meteor=batch(sphere,'#ffeccf',36)
  const branch=new T.Group()
  root.add(branch)
  for(const s of [-1,1]){
    const twig=new T.Mesh(new T.CylinderGeometry(.014,.07,2.9,6),new T.MeshBasicMaterial({color:'#302c28'}))
    twig.position.set(s*1.23,-.2,0)
    twig.rotation.z=s*.47
    branch.add(twig)
    for(let i=0;i<16;i++){
      const leaf=new T.Mesh(sphere,new T.MeshBasicMaterial({color:i%2?'#405d38':'#617734'}))
      leaf.position.set(s*(1.69-i*.064),-1.13+i*.126,.05)
      leaf.rotation.z=s*(i%2 ? .92 : -.43)
      leaf.scale.set(.071,.22,.042)
      branch.add(leaf)
    }
  }
  let weather=0
  const flash=new T.PointLight('#cbdfff',0,34)
  flash.position.set(0,8,-6)
  root.add(flash)
  function update(t:number,dt:number,night:boolean,season:number,mode:number,hero:T.Vector3,diyaAge:number,end:number,camera:T.PerspectiveCamera,reduced:boolean){
    const cycle=t%92
    const state=end>=0 ? 1 : mode || (season===2 ? 4 : cycle<25 ? 1 : cycle<43 ? 2 : cycle<65 ? 3 : cycle<80 ? 1 : 5)
    const snow=state===4
    weather=T.MathUtils.damp(weather,[2,4,5].includes(state)?1:0,2,dt)
    rain.visible=weather>.01
    rain.material.opacity=weather*(snow?.93:.44)
    if(rain.visible)for(let i=0;i<rain.count;i++){
      const u=(i*.619+t*(snow?.069:1.02))%1
      put(rain,i,Math.sin(i*734)*11+u*1.3+Math.sin(i+t)*.35,10-10*u,Math.cos(i*73)*10,snow?.038:.009,snow?.038:.172,.012,.15)
    }
    const lightning=state===5 && !reduced ? Math.exp(-((t%8-2)**2)/.095):0
    flash.intensity=lightning*340
    bugs.visible=meteor.visible=night
    if(night){
      for(let i=0;i<bugs.count;i++){
        const r=.46+1.35*Math.sin(i+t*.42)**2
        put(bugs,i,hero.x+r*Math.cos(i+t),hero.y+.9+.87*Math.sin(7*i+t*.75),hero.z+r*Math.sin(i+t),.023*(.6+.4*Math.sin(t*3+i)))
      }
      for(let i=0;i<36;i++){
        const u=(t%7-i*.009)/1.6
        put(meteor,i,14-u*33,11-u*6,-19,.076*(1-i/36)*(u>0&&u<1?1:0))
      }
    }
    const finale=end>=0
    const age=finale ? end-10 : diyaAge
    bowls.visible=flames.visible=glow.visible=age>=0
    const rise=smooth(end,19,26)
    if(age>=0)for(let i=0;i<240;i++){
      const a=finale ? i*tau/240 : Math.floor(i/3)*tau/20
      const v=smooth(age-i*.012,0,3)
      const radius=(5.9+(finale?i%4:i%3)*1.31)*(.35+.65*v)
      const heartX=10*Math.sin(a)**3
      const heartZ=-.64*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))-1.2
      const x=T.MathUtils.lerp(radius*Math.sin(a+t*.016),heartX,rise)
      const z=T.MathUtils.lerp(radius*Math.cos(a+t*.016),heartZ,rise)
      const y=.099+.025*Math.sin(i+t*2)+rise*.32
      const r=v*(finale || i<60 ? 1:0)
      put(bowls,i,x,y,z,.123*r,.094*r,.123*r)
      put(flames,i,x,y+.12,z,.046*r,(.1+.026*Math.sin(i+t*6))*r,.046*r)
      put(glow,i,x,y+.13,z,.17*r)
    }
    for(const m of [rain,bugs,meteor,bowls,flames,glow]) if(m.visible)m.instanceMatrix.needsUpdate=true
    branch.visible=!finale && camera.aspect>1.24 && camera.position.y>2
    branch.position.set(0,0,-3).applyQuaternion(camera.quaternion).add(camera.position)
    branch.quaternion.copy(camera.quaternion)
    branch.scale.x=camera.aspect*1.14
    branch.rotateZ(.024*Math.cos(t))
    return {state,weather,lightning}
  }
  return {root,update}
}
