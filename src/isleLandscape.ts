import * as T from 'three'

// The planks, the opening in the lotus beds and the walkers share one curve.
export const boardwalk = new T.CatmullRomCurve3([
  [1,1.78],[1,3.26],[2.14,4.59],[4.05,4.47],[6.26,3.42],
  [7.51,4.65],[6.7,6.65],[4.87,8.12],[5.4,9.87],
].map(([x,z])=>new T.Vector3(x,.6,z)))
export const jumpPoint = .5
export const planks = boardwalk.getSpacedPoints(69)

// Ginkgo fans have a split crown and a stalk. Blossom petals taper to a notch.
export function driftingLeaves(ginkgo:boolean,rand:()=>number) {
  const shape = new T.Shape()
  if(ginkgo) {
    shape.moveTo(-.04,-1)
    shape.lineTo(-.06,-.38)
    shape.quadraticCurveTo(-.65,-.34,-1,.24)
    shape.quadraticCurveTo(-.89,.89,-.15,.98)
    shape.lineTo(0,.61)
    shape.lineTo(.13,.96)
    shape.quadraticCurveTo(.86,.96,1,.18)
    shape.quadraticCurveTo(.55,-.37,.05,-.38)
    shape.lineTo(.04,-1)
  } else {
    shape.moveTo(0,-1)
    shape.bezierCurveTo(-.71,-.44,-.96,.55,-.24,.94)
    shape.lineTo(0,.66)
    shape.lineTo(.24,1)
    shape.bezierCurveTo(.98,.62,.6,-.43,0,-1)
  }
  const colours = ginkgo ? ['#ffb327','#ffe463','#ffde88'] : ['#ffb6ca','#fff2ef','#f36095']
  const leaves = new T.InstancedMesh(new T.ShapeGeometry(shape,5),
    new T.MeshBasicMaterial({side:T.DoubleSide}),96)
  const transform = new T.Object3D()
  const seeds = Array.from({length:leaves.count},(_,i)=>{
    leaves.setColorAt(i,new T.Color(colours[i%3]))
    return {x:rand()*16-8,y:rand()*7,z:rand()*11-4,s:.034+rand()*.076,phase:rand()*6.28}
  })
  leaves.raycast = () => {}
  leaves.frustumCulled = false
  let wind = 0
  function update(time:number,gust:number,delta:number){
    wind += delta*gust*1.81
    seeds.forEach(({x,y,z,s,phase},i)=>{
      const t = time*(.72+s*2)+phase
      const h = 7-(y+t*.48+wind*.52)%10
      transform.position.set((x+8+t*.27+wind)%16-8+Math.sin(t*1.78)*.38,h,z+Math.cos(t)*.53)
      transform.rotation.set(.92*Math.cos(t),.84*Math.sin(t*2),t*1.6)
      if(h<=.03){
        transform.position.y=.026
        transform.position.x-=h*.37
        transform.rotation.set(-Math.PI/2,0,t*.34)
      }
      transform.scale.setScalar(s*Math.min(1,3+h,7-h))
      transform.updateMatrix()
      leaves.setMatrixAt(i,transform.matrix)
    })
    leaves.instanceMatrix.needsUpdate = true
  }
  return {leaves,update}
}

// Fit each end to the local normal so the treads don't fan apart on corners.
export function walkway(winter:boolean) {
  const boards = winter ? ['#b6c3c5','#d5dcda','#ece9de'] : ['#c8a985','#e2c59f','#d8b78e']
  const geometry = new T.BoxGeometry().toNonIndexed()
  const positions:number[] = [], colours:number[] = []
  const steps = planks.length-1
  const vertex = new T.Vector3()
  for(let i=0;i<=steps;i++) {
    const tint = new T.Color(boards[(i*7+Math.floor(i/5))%3])
    const width = .626+.021*Math.sin(94*i)
    for(let j=0;j<geometry.attributes.position.count;j++){
      vertex.fromBufferAttribute(geometry.attributes.position,j)
      const u = T.MathUtils.clamp((i+vertex.z*.915)/steps,0,1)
      const centre = boardwalk.getPointAt(u)
      const tangent = boardwalk.getTangentAt(u)
      positions.push(centre.x+vertex.x*2*width*tangent.z, .547+.09*vertex.y, centre.z-vertex.x*2*width*tangent.x)
      colours.push(tint.r,tint.g,tint.b)
    }
  }
  const deck = new T.BufferGeometry()
  deck.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  deck.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  deck.computeVertexNormals()
  const tread = new T.Mesh(deck,new T.MeshStandardMaterial({vertexColors:true,roughness:.87}))
  tread.userData.facesPerPlank = geometry.attributes.position.count/3
  tread.userData.landmark = 6
  tread.castShadow = tread.receiveShadow = true
  return tread
}

// A fluted, shallow bowl with a radial colour gradient and fine raised veins.
export function lotusLeaf() {
  const vertices:number[] = [], colours:number[] = [], faces:number[] = []
  const rings = [0,.15,.52,.85,1]
  const steps = 80
  for(let j=0;j<rings.length;j++) {
    const r = rings[j]
    for(let i=0;i<=steps;i++) {
      const a = i*2*Math.PI/steps
      const rib = .5+.5*Math.cos(16*a)
      const edge = r*(1+r*(.056*Math.sin(5*a)+.03*Math.sin(9*a)-.06*rib))
      const h = r*(.13+.14*r+.055*Math.sin(a*4)+.04*rib+.064*Math.cos(7*a)*r)
      vertices.push(edge*Math.sin(a),h,edge*Math.cos(a))
      const light = (.32+.68*r**.56)*(1-.13*rib+.06*Math.sin(a*3))
      colours.push(light,light,light)
      if(i && j) {
        const k = j*(steps+1)+i
        faces.push(k-steps-2,k-1,k, k-steps-2,k,k-steps-1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// Layered, continuous ridgelines around the entire orbit. Each layer has its
// own peaks and foothills, fading to the lake colour at the waterline.
export function mountains(mist:T.Color) {
  const points:number[] = [], colours:number[] = []
  const layers = new T.Group()
  const material = new T.ShaderMaterial({
    side:T.DoubleSide, vertexColors:true,
    uniforms:{clock:{value:0},mist:{value:mist}, stone:{value:new T.Color()}, sun:{value:new T.Vector3()}, forward:{value:new T.Vector2()}, night:{value:false}, portrait:{value:0}},
    vertexShader:`
      varying vec3 vPos;
      varying vec3 vColor;
      uniform vec2 forward;
      uniform float portrait;
      void main(){
        vPos = position;
        vColor = color;
        // Bring the snow line into the narrower portrait field of view.
        if(color.b>1.5 && position.z < -24.) vPos.x+=portrait*15.;
        // Keep the near side of the ring below the lake as the camera orbits.
        vPos.y = mix(-1.,position.y,smoothstep(8.,15.,dot(vPos.xz,forward)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos,1.);
      }`,
    fragmentShader:`
      varying vec3 vPos;
      varying vec3 vColor;
      uniform vec3 mist, stone, sun;
      uniform float clock;
      uniform bool night;
      void main(){
        vec3 n = normalize(cross(dFdx(vPos),dFdy(vPos)));
        float light = max(dot(n,sun),0.);
        float altitude = smoothstep(0.,1.85,vPos.y);
        float haze = vColor.r * mix(.65,1.,altitude);
        vec3 tint = stone*(.7+.53*light+.21*vColor.g);
        tint *= 1.-.29*vColor.b;
        vec3 air = mix(mist,night ? vec3(.04,.08,.16) : vec3(.25,.43,.54),.32*altitude);
        if(vColor.b>1.5){
          float snow=smoothstep(.24,.6,n.y+.17*sin(vPos.x*1.8)+.07*(vPos.y-10.));
          float east=smoothstep(-.34,.6,n.x+.32*n.y);
          vec3 ice=mix(vec3(.34,.53,.72),vec3(1.,.93,.77),east);
          tint=mix(vec3(.066,.116,.19)*(.61+east),ice,snow);
          if(night) tint*=vec3(.13,.21,.37);
          haze=.82*smoothstep(2.,11.,vPos.y);
        }
        float clouds=sin(vPos.x*.29+clock*.21)+sin(vPos.z*.42+clock*.16+sin(.48*vPos.x));
        tint*=1.-.21*smoothstep(-.3,1.1,clouds);
        float fog=0.;
        for(int i=0;i<7;i++){
          vec3 p=mix(vPos,cameraPosition,float(i)*.028);
          float density=sin(p.x*.4-clock*.22+sin(p.z*.37))+sin(p.z*.75+clock*.14);
          fog+=exp(-abs(p.y-1.8-density*.53)*.86)*(.066+.027*density);
        }
        gl_FragColor = vec4(mix(mix(air,tint,haze),mist,fog),1.);
        #include <colorspace_fragment>
      }`,
  })
  for(let layer=0;layer<3;layer++){
    const count = 480
    function ridgePoint(i:number,row:number) {
      const a = (i%count)*2*Math.PI/count
      const t = a + layer*1.7
      const shape = Math.sin(7*t)+.7*Math.cos(12*t)+.45*Math.sin(23*t)+.14*Math.sin(69*t)
      const ridge = (2.75+layer*1.68)*(1+.35*shape)
      // A break in the high ridges exposes the rising sun beyond the lake.
      const valley = 1-T.MathUtils.smoothstep(Math.abs(a-.43),.12,.36)
      const peak = T.MathUtils.lerp(ridge,2.05+layer*1.05+shape*.65,valley)
      const f = row/5
      const r = 16+layer*9+Math.sin(5*t)*1.36+f*4.8+.71*Math.cos(t*24+f)
      return [r*Math.sin(a),f*peak-(1-f)*.55,-r*Math.cos(a)]
    }
    function vertex(i:number,row:number) {
      points.push(...ridgePoint(i,row))
      colours.push(.98-.19*layer,row/5,0)
    }
    for(let i=0;i<count;i++) for(let row=0;row<5;row++){
      vertex(i,row); vertex(i+1,row); vertex(i,row+1)
      vertex(i+1,row); vertex(i+1,row+1); vertex(i,row+1)
    }
    // Small, uneven conifers break the skyline on the two nearest ridges.
    if(layer<2) for(let i=0;i<count*4;i++){
      const a=i*Math.PI/(count*2)
      const [x,y,z]=ridgePoint(i/4,5)
      const h=.14+.36*Math.sin(i*71.1)**2+.11*Math.cos(i*1.17)
      const w=.08+h*.17
      for(const side of [-1,0,1]){
        points.push(x+w*side*Math.cos(a),y+(side ? -.12 : h),z+w*side*Math.sin(a))
        colours.push(.98-.19*layer,1,1)
      }
    }
  }
  // Jagged ridges radiate out from each summit. The face slope controls snow cover.
  for(const [x,z,height,width] of [[-41,-36,12,16],[-26,-45,15.3,19],[-12,-48,11.4,14],[36,-36,12,15],[54,-18,14,17],[-22,43,15,18],[32,39,13,18]]){
    function vertex(i:number,j:number){
      const a=i*Math.PI/24, f=j/14
      const r=width*f*(.84+.16*Math.cos(5*a)+.11*Math.sin(12*a)+.052*Math.sin(19*a+f*6))
      const y=height*(1-f)+Math.sin(a*8+f*12)*f*.72+Math.sin(a*17+f*23)*Math.min(f*4,1)*.34
      points.push(x+Math.cos(a)*r+f*2,y,z+Math.sin(a)*r)
      colours.push(1,1,2)
    }
    for(let j=0;j<14;j++) for(let i=0;i<48;i++){
      vertex(i,j); vertex(i+1,j); vertex(i,j+1)
      vertex(i+1,j); vertex(i+1,j+1); vertex(i,j+1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  layers.add(new T.Mesh(geometry,material))
  return {layers,uniforms:material.uniforms}
}
