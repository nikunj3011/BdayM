import * as T from 'three'

const tau = Math.PI*2
const fade = (n:number) => T.MathUtils.smoothstep(n,0,1)

// The ribbed paper narrows around a bright opening at the bottom.
function lanterns(){
  const profile = [[.13,-.28],[.15,-.25],[.22,-.07],[.236,.21],[.21,.26],[.13,.28],[0,.28]]
  const geometry = new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),12)
  const material = new T.ShaderMaterial({
    vertexShader:`
      varying vec2 coords;
      void main(){
        coords=vec2(uv.x,(position.y+.28)/.56);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coords;
      void main(){
        float h=coords.y;
        float seam=pow(abs(cos(coords.x*37.699)),35.);
        vec3 paper=mix(vec3(1.,.052,.007),vec3(1.,.94,.36),exp(-3.2*h));
        paper*=1.-.18*seam;
        if(h<.046 || h>.963) paper*=.39;
        gl_FragColor=vec4(paper,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(geometry,material,20)
  mesh.frustumCulled=false
  mesh.userData.landmark=4
  return mesh
}

function butterflies(){
  const outline = new T.Shape()
  outline.moveTo(0,0)
  outline.bezierCurveTo(.1,.15,.3,.29,.27,.12)
  outline.bezierCurveTo(.26,.039,.2,.01,.16,0)
  outline.bezierCurveTo(.3,-.16,.1,-.25,0,0)
  const geometry = new T.ShapeGeometry(outline,10)
  const colors = new Float32Array(geometry.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3){
    const x=geometry.attributes.position.getX(i/3)
    const c=x>.23 ? .29 : x<.1 ? .45 : 1
    colors.set([c,c,c],i)
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  const body = new T.SphereGeometry(1,8,6)
  const ink = new T.MeshBasicMaterial({color:'#341638'})
  const materials = ['#4aeaff','#ffcd27','#ff85ca'].map(color=>new T.MeshBasicMaterial({
    color,side:T.DoubleSide,vertexColors:true,toneMapped:false,
  }))
  return materials.map((material,i)=>{
    const insect = new T.Group()
    insect.userData.landmark=4
    const thorax = new T.Mesh(body,ink)
    thorax.scale.set(.018,.114,.02)
    insect.add(thorax)
    const wings = [-1,1].map(sign=>{
      const wing = new T.Mesh(geometry,material)
      wing.scale.x=sign
      insect.add(wing)
      return wing
    })
    insect.scale.setScalar(i===0 ? .87 : .67)
    return {insect,wings}
  })
}

// Model the koi along the X axis, then send a travelling wave from head to tail.
function flyingKoi(time:T.IUniform<number>){
  const body = new T.SphereGeometry(1,24,14)
  const points=body.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), taper=.69+.36*x
    points.setXYZ(i,.58*x,.26*points.getY(i)*taper,.225*points.getZ(i)*taper)
  }
  body.computeVertexNormals()
  const fin = new T.OctahedronGeometry(1)
  const sphere = new T.SphereGeometry(1,10,8)
  const pearl = new T.MeshStandardMaterial({color:'#fff3cf',emissive:'#633612',roughness:.38})
  const gold = new T.MeshStandardMaterial({color:'#ff7a08',emissive:'#a92900'})
  const ink = new T.MeshBasicMaterial({color:'#34112b'})
  return Array.from({length:5},(_,i)=>{
    const fish = new T.Group()
    fish.userData.landmark=2
    const skin = new T.MeshStandardMaterial({color:'#fff9e9',emissive:'#442215',roughness:.48})
    skin.onBeforeCompile = shader=>{
      shader.uniforms.clockTime=time
      shader.uniforms.phase={value:i*2.35}
      shader.vertexShader='uniform float clockTime,phase; varying vec3 local;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          local=position;
          transformed.z+=.116*pow(max(0.,.56-position.x),2.)*sin(clockTime*6.+position.x*4.+phase);
        `)
      shader.fragmentShader='varying vec3 local;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
          #include <color_fragment>
          float spot=sin(18.*local.x+3.*sin(local.y*14.))+cos(local.y*24.+local.z*10.);
          float red=smoothstep(.11,.23,spot+local.y*5.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.106,.005),red);
        `)
    }
    fish.add(new T.Mesh(body,skin))
    const tail = new T.Group()
    fish.add(tail)
    for(const side of [-1,1]){
      const lobe = new T.Mesh(fin,gold)
      lobe.position.set(-.155,.104*side,0)
      lobe.rotation.z=-side*.55
      lobe.scale.set(.268,.098,.04)
      tail.add(lobe)
      const eye = new T.Mesh(sphere,ink)
      eye.position.set(.393,.038,.151*side)
      eye.scale.setScalar(.033)
      fish.add(eye)
      const wing = new T.Mesh(fin,pearl)
      wing.position.set(.065,-.078,.186*side)
      wing.rotation.y=side*.64
      wing.scale.set(.208,.042,.1)
      fish.add(wing)
    }
    return {fish,tail}
  })
}

export function createWishes(){
  const group = new T.Group()
  const clock = {value:0}
  const lantern = lanterns()
  const koi = flyingKoi(clock)
  const swarm = butterflies()
  group.add(lantern,...koi.map(k=>k.fish),...swarm.map(b=>b.insect))
  const sparkCount = lantern.count*7+koi.length*21+90
  const points = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(sparkCount*3),3)
  const sizes = new T.BufferAttribute(new Float32Array(sparkCount),1)
  points.setAttribute('position',positions)
  points.setAttribute('radius',sizes)
  const sparks = new T.Points(points,new T.ShaderMaterial({
    uniforms:{height:{value:1}}, transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float radius;
      uniform float height;
      varying float halo;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        halo=step(.34,radius);
        gl_PointSize=clamp(radius*height/max(.1,-p.z),0.,152.);
        gl_Position=projectionMatrix*p;
        if(radius<.002) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      varying float halo;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=length(q);
        float flare=max(0.,1.-r);
        float star=exp(-r*5.)+.37*exp(-min(abs(q.x),abs(q.y))*17.)*flare;
        gl_FragColor=vec4(mix(vec3(1.,.91,.51),vec3(1.,.37,.07),halo),
          mix(star*1.7,flare*flare*.53,halo));
      }`,
  }))
  sparks.frustumCulled=false
  sparks.raycast=()=>{}
  sparks.renderOrder=3
  group.add(sparks)
  const transform = new T.Object3D()
  const next = new T.Vector3()
  const point = new T.Vector3()
  const paths = koi.map((_,i)=>{
    const side = i===1 || i===4 ? 1 : -1
    return new T.CatmullRomCurve3([
      [side*3.6,-.3,3.84],[side*5.76,1.8,2.26],[side*7.23,3.15,-.92],
      [side*5.45,4.36,-4.21],[side*3.15,5.97,-5.44],[side*5.9,9.2,-8.67],
    ].map(([x,y,z])=>new T.Vector3(x+(i%3)*.35,y,z+i*.32)))
  })
  function update(t:number,lanternAge:number,fishAge:number,lit:boolean,height:number,night:boolean){
    clock.value=t
    let k=0
    function spark(x:number,y:number,z:number,r:number){
      positions.setXYZ(k,x,y,z)
      sizes.setX(k++,r)
    }
    sparks.material.uniforms.height.value=height
    for(let i=0;i<lantern.count;i++){
      const summoned=i>=14
      const progress=summoned ? (lanternAge-(i-14)*.42)/10 : (t/(17+i%4)+i*.618)%1
      const u=T.MathUtils.clamp(progress,0,1)
      const side=i%2 ? -1 : 1
      const x=summoned ? 2.83+u*(i-15)*1.51 : side*(4.39+3.9*(.5+.5*Math.sin(i*37)))+u*side*1.79
      const y=summoned ? 1.64+u*7.8 : 9.7*u-.06
      const z=summoned ? 1.06-u*5.3 : -1.4-6*Math.cos(i*13.27)**2
      const s=(.71+.33*Math.cos(i))*fade(10*u)*fade((1-u)*6)
      transform.position.set(x+.43*Math.sin(i+t*.6)*fade(u*9),y,z)
      transform.rotation.set(.12*Math.sin(t*.8+i),t*.34+i,.14*Math.cos(t+i))
      transform.scale.setScalar(s)
      transform.updateMatrix()
      lantern.setMatrixAt(i,transform.matrix)
      spark(transform.position.x,y-.09*s,z+.17*s,2.4*s)
      for(let j=0;j<6;j++){
        const v=(j/6+t*.63)%1
        spark(transform.position.x+.17*Math.sin(4*v+i+j),y-.19-.9*v,z+.15*Math.cos(j),s*.145*(1-v))
      }
    }
    lantern.instanceMatrix.needsUpdate=true
    // Instances climb outside their launch bounds while the lamp is lit.
    lantern.boundingSphere=null
    koi.forEach(({fish,tail},i)=>{
      const u=i<2 ? (t/14+(i ? .12 : .43))%1 : T.MathUtils.clamp((fishAge-(i-2)*.56)/8,0,1)
      const s=fade(u*9)*fade((1-u)*5)*(i ? .93 : 1.23)
      fish.visible=s>.001
      paths[i].getPoint(u,fish.position)
      paths[i].getTangent(u,next)
      fish.rotation.set(0,Math.atan2(-next.z,next.x),Math.asin(next.y),'YXZ')
      fish.scale.setScalar(s)
      tail.position.set(-.539,0,.14*Math.sin(t*6-2.2+i*2.35))
      tail.rotation.y=.59*Math.sin(t*6-3.5+i*2.35)
      for(let j=0;j<21;j++){
        const v=(j/21+t*.58)%1
        paths[i].getPoint(Math.max(0,u-.052-.142*v),point)
        spark(point.x+.2*Math.sin(j*41+v),point.y+.18*Math.cos(j*23),point.z,.192*(1-v)*s)
      }
    })
    swarm.forEach(({insect,wings},i)=>{
      const a=t*(1.31+i*.29)+i*tau/3
      const r=(lit ? .67 : .94)+.15*Math.cos(3*a)
      insect.position.set(2.83+Math.cos(a)*r,2.11+.43*Math.sin(2*a)+.09*Math.sin(a*6.9),1.5+r*Math.sin(a))
      insect.rotation.set(-.26,.62*Math.cos(a),.55*Math.sin(a))
      wings[0].rotation.y=.58+.73*Math.sin(t*16+i)
      wings[1].rotation.y=-wings[0].rotation.y
    })
    for(let i=0;i<90;i++){
      const a=i*2.4+t*.13, r=3.2+4*Math.sin(i*51)**2
      spark(r*Math.cos(a),.38+1.05*Math.sin(t*.62+i)**2,r*Math.sin(a),(night ? .22 : .08)*fade(Math.sin(t*2+i*8)))
    }
    positions.needsUpdate=sizes.needsUpdate=true
  }
  return {group,update}
}
