import * as T from 'three'
import { billows } from './isleAir'

const palettes = [
  {zenith:'#378ac7', horizon:'#ffdfb1', disc:'#ffbf63', halo:'#ffe6a5', stone:'#386454',
    nightSky:'#08152d', dusk:'#455881', lake:'#0b2a38', glow:'#d5e6ff'},
  {zenith:'#67a7c8', horizon:'#ffc37b', disc:'#ffb432', halo:'#ffdc85', stone:'#645337',
    nightSky:'#0b1629', dusk:'#856156', lake:'#112b35', glow:'#ffdb99'},
  {zenith:'#4383b3', horizon:'#ffe0c0', disc:'#ffd6a0', halo:'#fff1c9', stone:'#425965',
    nightSky:'#05122c', dusk:'#355787', lake:'#0b2138', glow:'#b4d9ff'},
  {zenith:'#247bbf', horizon:'#bde6f5', disc:'#ffce72', halo:'#ffedb2', stone:'#245647',
    nightSky:'#06172f', dusk:'#2c596c', lake:'#062936', glow:'#c1e4f5'},
  {zenith:'#465d88', horizon:'#b9e5e8', disc:'#e9ffff', halo:'#d4fffb', stone:'#21515b',
    nightSky:'#071530', dusk:'#34576d', lake:'#082836', glow:'#bde8ff'},
  {zenith:'#578cca', horizon:'#ffb36b', disc:'#ffbb46', halo:'#ffda8e', stone:'#694430',
    nightSky:'#181234', dusk:'#874e43', lake:'#302040', glow:'#ffe4bd'},
  {zenith:'#8658ae', horizon:'#ff957e', disc:'#ffcf6a', halo:'#fff2bc', stone:'#673452',
    nightSky:'#200f38', dusk:'#893e68', lake:'#361932', glow:'#ffcfba'},
]

// The outer ridge is about 40 units away. Both lights rise beyond that range.
export const sourcePosition = new T.Vector3(18,7.4,-53)

export function createSky() {
  const uniforms = {
    rainbow:{value:0},source:{value:sourcePosition.clone()}, zenith:{value:new T.Color()}, horizon:{value:new T.Color()},
    disc:{value:new T.Color()}, halo:{value:new T.Color()},
    night:{value:false}, time:{value:0},
  }
  const dome = new T.Mesh(new T.SphereGeometry(155,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 world;
      void main(){
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform vec3 zenith, horizon, halo, source;
      uniform bool night;
      uniform float time,rainbow;
      ${billows}
      float hash(vec2 p){
        vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec3 ray = normalize(world-cameraPosition);
        vec3 toSun = normalize(source-cameraPosition);
        float separation = length(ray-toSun);
        float height = night ? smoothstep(-.055,.105,ray.y) : smoothstep(-.055,.17,ray.y);
        vec3 sky = mix(horizon,zenith,height);
        if(night && ray.y>0.){
          vec2 field = vec2(atan(ray.x,ray.z),asin(ray.y))*53.;
          vec2 cell = floor(field);
          float seed = hash(cell);
          vec2 star = fract(field)-.18-.64*vec2(hash(cell+7.),hash(cell-4.));
          float twinkle = .7+.3*sin(time*1.8+seed*95.);
          float spark = smoothstep(.6,1.,seed)*twinkle*exp(-length(star)*32.);
          sky += vec3(.75,.89,1.)*spark*1.15*smoothstep(0.,.04,ray.y);
        }
        float scatter = exp(-separation*(night ? 32. : 11.));
        sky = mix(sky,halo,scatter*.89);
        sky += halo*pow(scatter,2.)*(night ? .61 : .94);
        if(ray.y>-.015 && ray.y<.65){
          vec2 wind=vec2(atan(ray.x,-ray.z)*3.5,ray.y*13.)+vec2(-time*.033,3.18);
          float n=billow(wind+.18*billow(wind*1.8+time*.04));
          float cloud=smoothstep(.43,.68,n)*smoothstep(-.015,.075,ray.y);
          vec3 lining=mix(horizon,halo,smoothstep(.0,.65,1.-separation));
          vec3 vapor=night ? mix(zenith,lining,.25) : mix(lining,vec3(1.,.96,.93),.74);
          sky=mix(sky,vapor,cloud*(night ? .56 : .55));
        }
        float arc=length(vec2(ray.x,ray.y+.23));
        float band=(arc-.51)/.056;
        vec3 spectrum=.52+.48*cos(vec3(0.,2.,4.)+band*5.);
        sky+=rainbow*spectrum*.37*smoothstep(0.,.3,band)*(1.-smoothstep(.7,1.,band))*step(ray.z,0.);
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder = -2
  // Opaque geometry and normal depth testing let the peaks cover the lower limb.
  const orb = new T.Mesh(new T.SphereGeometry(1,64,40),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 surface;
      void main(){
        surface = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 surface;
      uniform vec3 disc,halo;
      uniform bool night;
      float hash(vec2 p){
        vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p) {
        vec2 b=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),
                   mix(hash(b+vec2(0,1)),hash(b+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec3 n = normalize(surface);
        vec2 p = n.xy+n.z*.28;
        float grain = noise(p*4.)*.54+noise(p*11.)*.3+noise(p*29.)*.16;
        vec3 c;
        if(night){
          float mare = smoothstep(.37,.76,grain);
          c = mix(disc,halo,.45*mare+.09*(1.-n.y));
        }else{
          c = mix(disc,vec3(1.,1.,.65),clamp(.64+.36*n.y+.18*(grain-.5),0.,1.));
        }
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }))
  orb.position.copy(sourcePosition)
  return {
    dome,orb,uniforms,
    set(index:number,night:boolean){
      const palette = palettes[index]
      orb.scale.setScalar(night ? 2.62 : index===1 ? 4.22 : 3.16)
      uniforms.night.value = night
      uniforms.zenith.value.set(night ? palette.nightSky : palette.zenith)
      uniforms.horizon.value.set(night ? palette.dusk : palette.horizon)
      uniforms.disc.value.set(night ? '#fffdf1' : palette.disc)
      uniforms.halo.value.set(night ? palette.glow : palette.halo)
      return palette
    },
  }
}

// Capture direct light and sky radiance at the path, then filter it for the
// diffuse and rough specular bounce on all the standard materials.
export function createBounce(renderer:T.WebGLRenderer,scene:T.Scene,lake:T.Mesh) {
  const cube = new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType})
  const capture = new T.CubeCamera(.08,240,cube)
  capture.position.set(0,2.12,1.64)
  const pmrem = new T.PMREMGenerator(renderer)
  // Use a diffuse water proxy during capture to avoid six nested reflections.
  const water = new T.Mesh(new T.PlaneGeometry(240,240),new T.MeshLambertMaterial())
  water.rotation.x = -Math.PI/2
  let filtered:T.WebGLRenderTarget | undefined
  return {
    update(color:T.Color,night:boolean){
      scene.environment = null
      lake.visible = false
      water.material.color.copy(color)
      scene.add(water)
      const auto = renderer.shadowMap.autoUpdate
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = true
      try {
        capture.update(renderer,scene)
        filtered = pmrem.fromCubemap(cube.texture,filtered)
        scene.environment = filtered.texture
        scene.environmentIntensity = night ? .55 : .65
      } finally {
        renderer.shadowMap.autoUpdate = auto
        scene.remove(water)
        lake.visible = true
      }
    },
    dispose(){
      scene.environment = null
      water.geometry.dispose()
      water.material.dispose()
      filtered?.dispose()
      cube.dispose()
      pmrem.dispose()
    },
  }
}
