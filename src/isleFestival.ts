import * as T from 'three'

function makeKite() {
  const root = new T.Group()
  root.userData.landmark = 8
  const frame = new T.Group()
  root.add(frame)
  const corners = [[0,.79,0],[-.67,.14,-.12],[0,-.95,0],[.67,.14,-.12]]
  const vertices:number[] = [], shades:number[] = []
  // The folded panels bow away from a central spar.
  for(let i=0;i<4;i++) {
    const a = new T.Vector3(...corners[i])
    const b = new T.Vector3(...corners[(i+1)%4])
    const centre = new T.Vector3(0,.12,.14)
    const fabric = ['#d43527','#ffb533','#f04a26','#ffda70'][i]
    let inside = 0
    for(const [outside,color] of [[.27,'#243c51'],[.34,'#fff2bf'],[.87,fabric],[.93,'#fff1bf'],[1,'#962c24']] as const){
      for(const [point,v] of [[a,inside],[a,outside],[b,outside],[b,outside],[b,inside],[a,inside]] as const){
        vertices.push(...centre.clone().lerp(point,v).toArray())
        shades.push(...new T.Color(color).toArray())
      }
      inside = outside
    }
  }
  const cloth = new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  cloth.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  cloth.computeVertexNormals()
  const sail = new T.Mesh(cloth,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,emissive:'#381507',roughness:.87,
  }))
  frame.add(sail)
  const bows = new T.InstancedMesh(new T.ConeGeometry(.103,.2,4),new T.MeshBasicMaterial(),10)
  for(let i=0;i<10;i++) bows.setColorAt(i,new T.Color(i%4<2 ? '#e6442a' : '#ffca4a'))
  bows.frustumCulled=false
  root.add(bows)
  // A narrow tube follows each curve and remains visible at oblique angles.
  const count = 30
  function cord(color:string,radius:number){
    const mesh = new T.InstancedMesh(new T.CylinderGeometry(radius,radius,1,5),new T.MeshBasicMaterial({color}),count)
    mesh.frustumCulled=false
    mesh.raycast=()=>{}
    root.add(mesh)
    return mesh
  }
  const tether = cord('#83715a',.009)
  const tail = cord('#b74228',.022)
  const transform = new T.Object3D()
  const axis = new T.Vector3(0,1,0)
  const start = new T.Vector3()
  const a = new T.Vector3(), b = new T.Vector3(), line = new T.Vector3()
  function strand(mesh:T.InstancedMesh,i:number) {
    line.subVectors(b,a)
    transform.position.lerpVectors(a,b,.5)
    transform.scale.set(1,line.length()+.004,1)
    transform.quaternion.setFromUnitVectors(axis,line.normalize())
    transform.updateMatrix()
    mesh.setMatrixAt(i,transform.matrix)
    a.copy(b)
  }
  function update(t:number,age:number,aspect:number,reduced:boolean,wind:number) {
    const u=T.MathUtils.clamp(age/6,0,1)
    const gust=Math.sin(Math.PI*u)**2
    const narrow=1-T.MathUtils.smoothstep(aspect,.75,1.48)
    frame.position.set(-7.63+3.85*narrow+.53*Math.sin(t*.68)+1.61*gust,
      5.44+narrow*1.08+.32*Math.sin(t*.9)+gust*Math.sin(u*7-1)*1.25,
      -1.88+.72*Math.cos(t*.7)-2*gust)
    frame.rotation.set(.25+.16*Math.cos(t*1.3),.16+.37*Math.sin(t*.86),.33+.16*Math.sin(t*1.1)-.89*gust+.24*wind)
    frame.scale.setScalar(reduced && age<3 ? 1.16 : 1)
    a.set(-4.27,.74,.44)
    for(let i=0;i<count;i++){
      const v=(i+1)/count
      b.set(-4.27,.74,.44).lerp(frame.position,v)
      b.y-=Math.sin(Math.PI*v)*(.42-.28*gust)
      strand(tether,i)
    }
    a.set(0,-.94,0).applyQuaternion(frame.quaternion).add(frame.position)
    start.copy(a)
    for(let i=0;i<count;i++){
      const v=(i+1)/count
      b.copy(start)
      b.x+=v*(.75+.46*Math.sin(8*v-2.9*t)+gust)
      b.y-=v*(2.01+.15*Math.cos(7*v-2.9*t))
      b.z+=v*.43*Math.cos(10*v-t*3.4)
      strand(tail,i)
      if(i%6===5) for(let j=0;j<2;j++){
        const side=j===0 ? -1 : 1
        transform.position.copy(b)
        transform.position.x+=side*.095
        transform.rotation.set(.4*Math.sin(t+i),0,side*Math.PI/2+.3*Math.sin(i-t*3))
        transform.scale.setScalar(1)
        transform.updateMatrix()
        bows.setMatrixAt(Math.floor(i/6)*2+j,transform.matrix)
      }
    }
    for(const mesh of [tether,tail,bows]) mesh.instanceMatrix.needsUpdate=true
    bows.boundingSphere=null
  }
  return {root,update}
}

// Each spark and its trailing points share one analytic path. Time offsets
// keep trails smooth when mobile devices render fewer frames.
function makeFireworks(){
  const geometry = new T.BufferGeometry()
  const origins:number[]=[], velocities:number[]=[], colors:number[]=[], timing:number[]=[]
  let seed=777
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  function burst(x:number,y:number,z:number,start:number,tint:string,small=false){
    const count=small ? 16 : 92
    for(let i=0;i<count;i++){
      const a=2.4*i, vertical=1-2*(i+.5)/count
      const speed=(small ? 1.65 : 4.85)*(.54+.54*random())
      const radial=Math.sqrt(1-vertical*vertical)*speed
      const lifetime=small ? .19+.21*random() : 1.05+.88*random()
      const color=new T.Color(i%6 ? tint : '#ffe795')
      for(let j=0;j<(small ? 4 : 10);j++){
        origins.push(x,y,z)
        velocities.push(Math.cos(a)*radial,vertical*speed,Math.sin(a)*radial)
        colors.push(...color.toArray())
        timing.push(start,lifetime,j*.021,small ? .062 : .108)
      }
    }
  }
  for(let i=0;i<9;i++) burst(-.475,2.03+.104*i,-.64,.13*i,'#ff9729',true)
  burst(-7.4,4.6,-6.3,1.04,'#ff493d')
  burst(6.2,4.2,-7,1.83,'#ffb42e')
  burst(-4.2,6.2,-8,2.62,'#64e0ff')
  burst(4.1,5.7,-5.5,3.54,'#ff6e93')
  burst(-6.5,4.2,-4.8,4.47,'#ffb731')
  burst(7.6,4.9,-6.7,4.8,'#ffe19b')
  geometry.setAttribute('position',new T.Float32BufferAttribute(origins,3))
  geometry.setAttribute('velocity',new T.Float32BufferAttribute(velocities,3))
  geometry.setAttribute('tint',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('timing',new T.Float32BufferAttribute(timing,4))
  const uniforms = {time:{value:0},height:{value:0},width:{value:1},reduced:{value:false}}
  const sparks=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec3 velocity,tint;
      attribute vec4 timing;
      uniform float time,height,width;
      uniform bool reduced;
      varying vec3 shade;
      varying float intensity;
      void main(){
        float t=(reduced ? .59 : time-timing.x)-timing.z;
        if(t<0. || t>timing.y) {
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        vec3 p=position;
        if(timing.w>.09) p.x*=width;
        p+=velocity*(1.-exp(-1.65*t))*.606;
        p.y-=.73*t*t;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        shade=mix(tint,vec3(1.,.94,.66),.64*exp(-4.*t));
        intensity=(1.-smoothstep(.44,1.,t/timing.y))*exp(-10.*timing.z);
        gl_PointSize=clamp(height*timing.w*(1.+intensity)/max(.1,-eye.z),2.,13.);
      }`,
    fragmentShader:`
      varying vec3 shade;
      varying float intensity;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float alpha=(1.-smoothstep(.22,1.,r))*intensity;
        gl_FragColor=vec4(shade+vec3(.42)*exp(-9.*r),alpha);
        #include <colorspace_fragment>
      }`,
  }))
  sparks.frustumCulled=false
  sparks.renderOrder=5
  sparks.raycast=()=>{}
  return {sparks,uniforms}
}

export function createFestival(){
  const group=new T.Group()
  const kite=makeKite()
  const {sparks,uniforms}=makeFireworks()
  const glimmer=new T.PointLight('#ff9d43',0,3.4)
  glimmer.position.set(-.48,2.52,-.1)
  group.add(kite.root,sparks,glimmer)
  function update(t:number,kiteAge:number,age:number,aspect:number,height:number,reduced:boolean,wind:number){
    kite.update(t,kiteAge,aspect,reduced,wind)
    sparks.visible=age>=0 && age<(reduced ? 2.8 : 6.8)
    uniforms.time.value=age
    uniforms.height.value=height
    uniforms.reduced.value=reduced
    uniforms.width.value=T.MathUtils.clamp(aspect,.57,1)
    glimmer.intensity=age>=0 && age<1.15 && !reduced ? 2.6*Math.sin(age*Math.PI/1.15) : 0
  }
  return {group,update}
}
