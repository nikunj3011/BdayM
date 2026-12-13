import * as T from 'three'

// Shared wind-driven density field for the high clouds and the low lake mist.
export const billows = `
  float airHash(vec2 p) {
    vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float airNoise(vec2 p) {
    vec2 f=fract(p), i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(airHash(i),airHash(i+vec2(1.,0.)),f.x),
               mix(airHash(i+vec2(0.,1.)),airHash(i+1.),f.x),f.y);
  }
  float billow(vec2 p) {
    float n=0.;
    float a=.54;
    for(int i=0;i<4;i++){
      n+=airNoise(p)*a;
      p=mat2(1.72,1.32,-1.32,1.72)*p+13.21;
      a*=.49;
    }
    return n;
  }`

// Longitudinal contours of a single cupped petal. The centre dips below
// the waterline, leaving the open face of the petal towards the boardwalk.
function petalGeometry() {
  const tip = [-8.6,6.6,-2.1], stem = [7.83,1.2,9.62]
  const curves = [
    [[-9.54,4.05,1.38],[-8.64,1.85,4.91],[-6.23,.82,7.5],[-1.57,.38,10.6],[4.36,.47,11.55]],
    [[-9.3,3.34,.08],[-8.43,.84,3.53],[-6.1,-.42,6.44],[-1.21,-.51,9.4],[4.68,-.32,10.63]],
    [[-9.12,2.8,-2.75],[-7.71,-.26,-1.38],[-4,-1,0],[1,-1,4.4],[5.87,-.83,8.31]],
    [[-7.98,3.03,-5],[-5.49,.24,-7.27],[-1.28,-.32,-8.05],[6.23,-.5,-5.8],[10.56,-.34,2.6]],
    [[-6.21,5.75,-5.28],[-2.8,4.4,-7.96],[2.47,3,-8.45],[8.18,1.68,-5.16],[10.38,.84,2.4]],
  ].map(c=>new T.CatmullRomCurve3([tip,...c,stem].map(p=>new T.Vector3(...p))))
  const geometry = new T.PlaneGeometry(1,1,104,40)
  const {position,uv} = geometry.attributes
  for(let i=0;i<=104;i++){
    const across = new T.CatmullRomCurve3(curves.map(c=>c.getPoint(i/104)))
    for(let j=0;j<=40;j++){
      const k = j*105+i
      const v = uv.getY(k)
      const p = across.getPoint(v)
      position.setXYZ(k,p.x,p.y,p.z)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

export function createAir(){
  const group = new T.Group()
  const uniforms = {
    time:{value:0}, night:{value:false}, opening:{value:1}, narrow:{value:0},
    tint:{value:new T.Color()}, mist:{value:new T.Color()},
  }
  const petal = new T.Mesh(petalGeometry(),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform float time,opening,narrow;
      varying vec2 coords;
      varying vec3 world;
      void main(){
        coords=uv;
        world=position;
        // Curl the tip inward on portrait screens without shrinking the garden.
        float endFold=1.-smoothstep(0.,.185,uv.x);
        world.x*=1.-narrow*(.37+.12*endFold);
        world.y+=narrow*endFold*1.06;
        world.z+=narrow*smoothstep(.7,1.,uv.x)*1.9;
        world.y=(world.y+.43)*opening*.73-.43;
        world.x+=.15*sin(uv.x*9.+time*.65)*max(0.,world.y)*.22;
        world.y+=.085*sin(uv.x*21.+time*.77)*abs(uv.y-.5)*2.;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform bool night;
      uniform vec3 tint;
      uniform float opening;
      varying vec2 coords;
      varying vec3 world;
      void main(){
        float t=coords.x, v=coords.y;
        float edge=pow(abs(2.*v-1.),8.);
        float rim=smoothstep(.98,1.,abs(2.*v-1.));
        float thread=v*139.+.85*sin(t*8.+v*15.)+.25*sin(26.*t+v*32.);
        float veins=pow(.5+.5*cos(thread),15.);
        float pigment=clamp(.19+.84*exp(-5.2*t)+.14*edge+.17*veins,0.,1.);
        vec3 silk=mix(night ? tint*.28 : vec3(1.,.92,.91),tint,pigment);
        silk=mix(silk,vec3(1.,.63,.05),smoothstep(.83,1.,t));
        silk+=rim*vec3(.46,.26,.18);
        float opacity=mix(.63,.125,smoothstep(.16,.68,v))+.16*edge+.09*veins+.45*exp(-7.*t)+rim*.26;
        // Fade the near wall when orbiting around the back of the flower.
        float nearSide=smoothstep(.55,.98,dot(normalize(world.xz),normalize(cameraPosition.xz)));
        opacity*=1.-nearSide*.78*smoothstep(.52,1.6,world.y);
        gl_FragColor=vec4(silk,min(.72,opacity*.76)*opening*smoothstep(-.04,.18,world.y));
        #include <colorspace_fragment>
      }`,
  }))
  petal.renderOrder=1
  group.add(petal)
  const mist = new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 coords;
      varying float seed;
      uniform float time;
      void main(){
        coords=uv;
        seed=instanceMatrix[3].x;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        center.xy+=vec2(position.x*instanceMatrix[0].x,position.y*instanceMatrix[1].y);
        center.x+=.88*sin(seed+time*.19);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      ${billows}
      uniform float time;
      uniform vec3 mist;
      varying float seed;
      varying vec2 coords;
      void main(){
        float n=billow(coords*vec2(4.5,1.85)+vec2(seed-time*.127,seed+time*.034));
        float alpha=(seed < -2. && seed > -6. ? .54 : 1.)*smoothstep(.24,.76,n)*(1.-smoothstep(.0,.51,length(coords-.5)));
        gl_FragColor=vec4(mist,.65*alpha);
        #include <colorspace_fragment>
      }`,
  }),25)
  mist.frustumCulled=false
  for(let i=0;i<mist.count;i++){
    const a=i*2.4
    const close=i>=15 && i<19
    const x=i>=19 ? (i-21.5)*3.53 : close ? (i%2 ? -5.04 : 5.64) : 10.3*Math.cos(a)
    const z=i>=19 ? 5.75+1.9*Math.cos(i*4) : close ? (i<17 ? 4.65 : -.47) : 8*Math.sin(a)-1.8
    mist.setMatrixAt(i,new T.Matrix4().makeScale(close ? 5.42 : 6+i%4,i>=19 ? .62 : z>0 ? 1.16 : 2.1,1).setPosition(x,.32+.16*Math.cos(i),z))
  }
  mist.renderOrder=2
  group.add(mist)
  return {
    group,
    resize(aspect:number){
      uniforms.narrow.value=1-T.MathUtils.smoothstep(aspect,.85,1.76)
    },
    set(chapter:number,night:boolean,fog:T.Color){
      uniforms.tint.value.set(['#ff387c','#ff9b16','#37b4ff','#ff629e','#84dcff','#ffac33','#ff609b'][chapter])
      uniforms.night.value=night
      uniforms.mist.value.copy(fog).lerp(new T.Color('#fffafa'),night ? .18 : .64)
    },
    update(time:number,delta:number,open:boolean,reduced:boolean){
      uniforms.time.value=time
      const target=open ? 1 : 0
      uniforms.opening.value=reduced ? target : T.MathUtils.damp(uniforms.opening.value,target,3,delta)
      petal.visible=uniforms.opening.value>.005
    },
  }
}
